import Phaser from 'phaser';
import { EVENTS, PALETTE, STATUS_TYPES } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { i18n } from '../../core/LocalizationManager.js';
import { StatusEffectSystem } from '../../systems/StatusEffectSystem.js';
import { ensureEnemyTextures } from './EnemySpriteGenerator.js';

const PATTERN_ORDER = ['stone_slam', 'horn_charge', 'noda_volley'];

/**
 * BossController (Fase 7): Boss Multi-Fase Pertama — MAHESWARA WATU.
 * - Kompatibel penuh dengan CombatSystem (hitboxes, stagger, Poison/Burn, Perfect Dodge)
 * - Fase 1 (100%-50% HP): Stone Slam AoE, Horn Charge, 3-Way Noda Volley
 * - Fase 2 (<=50% HP): Amukan Noda — kecepatan & damage meningkat, Double Shockwave, 5-Way Radial Burst
 */
export class BossController {
  constructor(scene, def, spawnX, spawnY, { onDefeated = null } = {}) {
    this.scene = scene;
    this.def = def;
    this.spawnX = spawnX;
    this.spawnY = spawnY;
    this.onDefeated = onDefeated;

    ensureEnemyTextures(scene);

    this.hp = def.maxHp;
    this.stagger = 0;
    this.phase = 1;
    this._alive = true;
    this.engaged = false;
    this._patternIdx = 0;

    this.state = 'dormant'; // dormant | chase | telegraph | attack | recover | stagger
    this.stateTimerMs = 0;
    this.activePattern = 'stone_slam';
    this.aimAngle = Math.PI / 2;
    this._chargeHitApplied = false;

    this.statusEffects = new StatusEffectSystem();

    this.physicsAnchor = scene.add.zone(spawnX, spawnY, 26, 18);
    scene.physics.add.existing(this.physicsAnchor);
    /** @type {Phaser.Physics.Arcade.Body} */
    this.physicsBody = this.physicsAnchor.body;
    this.physicsBody.setSize(26, 18);
    this.physicsBody.setCollideWorldBounds(true);

    this.container = scene.add.container(spawnX, spawnY + 10);
    this.auraCircle = scene.add
      .circle(0, -14, 24, PALETTE.NODA_VIOLET, 0.18)
      .setStrokeStyle(1, PALETTE.DAYA_CYAN, 0.5);
    this.sprite = scene.add.image(0, 0, def.textureKey).setOrigin(0.5, 0.92);
    this.container.add([this.auraCircle, this.sprite]);

    this.telegraphGraphics = scene.add.graphics().setDepth(8);
  }

  get x() {
    return this.physicsAnchor.x;
  }

  get y() {
    return this.physicsAnchor.y;
  }

  getFootY() {
    return this.physicsAnchor.y + 10;
  }

  isAlive() {
    return this._alive;
  }

  getHitboxRect() {
    return new Phaser.Geom.Rectangle(this.x - 19, this.y - 26, 38, 34);
  }

  applyStatus(effect) {
    if (!this._alive || !effect) return;
    this.statusEffects.apply(effect);
  }

  receiveDamage(rawAmount, { stagger = 0 } = {}) {
    if (!this._alive || rawAmount <= 0) return null;

    if (!this.engaged) {
      this._engage();
    }

    const mult = this.statusEffects.getDamageTakenMultiplier();
    const damage = Math.max(1, Math.round(rawAmount * mult));
    this.hp = Math.max(0, this.hp - damage);

    this.sprite.setTint(0xffffff);
    this.scene.time.delayedCall(95, () => {
      if (this.sprite && this.sprite.scene) {
        if (this.phase === 2) this.sprite.setTint(0xe3c7ff);
        else this.sprite.clearTint();
      }
    });

    // Cek Transisi ke Fase 2 (<= 50% HP)
    if (this.phase === 1 && this.hp > 0 && this.hp / this.def.maxHp <= this.def.phase2Threshold) {
      this._enterPhase2();
    }

    // Akumulasi Stagger Gauge
    let justStaggered = false;
    if (stagger > 0 && !this.statusEffects.isStaggered()) {
      this.stagger += stagger;
      if (this.stagger >= this.def.maxStagger) {
        this.stagger = 0;
        justStaggered = true;
        this.statusEffects.apply({ type: STATUS_TYPES.STAGGER, durationMs: 2200 });
        this.state = 'stagger';
        this.telegraphGraphics.clear();
        if (this.physicsBody) this.physicsBody.setVelocity(0, 0);
      }
    }

    const defeated = this.hp <= 0;
    if (defeated) {
      this._handleDefeat();
    } else {
      this._emitBossHud();
    }

    return { damage, justStaggered, defeated };
  }

  _engage() {
    this.engaged = true;
    this.state = 'chase';
    this.stateTimerMs = 600;
    this._emitBossHud();
  }

  _enterPhase2() {
    this.phase = 2;
    this.auraCircle.setFillStyle(PALETTE.NODA_VIOLET, 0.34).setScale(1.22);
    this.sprite.setTint(0xe3c7ff);
    eventBus.emit(EVENTS.UI_TOAST, {
      message: i18n.t('dungeon.phase2Banner'),
      tone: 'danger',
      duration: 3000,
    });
    this._emitBossHud();
  }

  _handleDefeat() {
    this._alive = false;
    this.engaged = false;
    this.statusEffects.clearAll();
    this.telegraphGraphics.clear();
    this.container.setVisible(false);
    if (this.physicsBody) {
      this.physicsBody.setVelocity(0, 0);
      this.physicsBody.enable = false;
    }
    eventBus.emit(EVENTS.BOSS_HUD_HIDE, {});
    if (typeof this.onDefeated === 'function') {
      this.onDefeated(this);
    }
  }

  resetForRetry() {
    if (!this._alive) return;
    this.hp = this.def.maxHp;
    this.stagger = 0;
    this.phase = 1;
    this.engaged = false;
    this.state = 'dormant';
    this.statusEffects.clearAll();
    this.telegraphGraphics.clear();
    this.auraCircle.setFillStyle(PALETTE.NODA_VIOLET, 0.18).setScale(1);
    this.sprite.clearTint();

    this.physicsAnchor.setPosition(this.spawnX, this.spawnY);
    if (this.physicsBody) {
      this.physicsBody.reset(this.spawnX, this.spawnY);
      this.physicsBody.setVelocity(0, 0);
    }
    this.container.setPosition(this.spawnX, this.spawnY + 10);
    eventBus.emit(EVENTS.BOSS_HUD_HIDE, {});
  }

  resetAfterPlayerDefeat() {
    this.resetForRetry();
  }

  update(deltaMs, player, combatSystem) {
    if (!this._alive) return;
    if (combatSystem?.isPlayerRespawnProtected?.() || player.stats.isDead()) {
      if (this.physicsBody) this.physicsBody.setVelocity(0, 0);
      this.telegraphGraphics.clear();
      return;
    }

    // Status DoT (Poison / Burn)
    this.statusEffects.update(deltaMs, (amount, statusType) => {
      if (!this._alive) return;
      this.hp = Math.max(0, this.hp - amount);
      combatSystem.feedback.showFloatingText(this.x, this.y - 32, `${amount}`, {
        color: statusType === STATUS_TYPES.BURN ? '#f27d3b' : '#67d156',
        fontSize: '10px',
      });
      if (this.phase === 1 && this.hp > 0 && this.hp / this.def.maxHp <= this.def.phase2Threshold) {
        this._enterPhase2();
      }
      if (this.hp <= 0) {
        this._handleDefeat();
      } else {
        this._emitBossHud();
      }
    });

    if (!this._alive) return;

    // Aktivasi arena boss ketika pemain melangkah masuk ke Altar Utara;
    // jika pemain kabur keluar wilayah arena Boss, Boss berhenti mengejar,
    // kembali ke altar asalnya, dan memulihkan HP dengan cepat!
    const playerInBossArena =
      player.y <= 12.6 * 16 &&
      Phaser.Math.Distance.Between(player.x, player.y, this.spawnX, this.spawnY) <= 170;

    if (!this.engaged) {
      if (playerInBossArena && !player.stats.isDead()) {
        this._engage();
      } else {
        this._updateReturningAndRegen(deltaMs);
        return;
      }
    } else if (!playerInBossArena) {
      // Pemain kabur keluar arena Boss -> disengage, balik ke altar & pulih cepat!
      this.engaged = false;
      this.state = 'returning';
      this.statusEffects.clearAll();
      this.telegraphGraphics.clear();
      eventBus.emit(EVENTS.BOSS_HUD_HIDE, {});
      this._updateReturningAndRegen(deltaMs);
      return;
    }

    if (player.stats.isDead()) {
      this.physicsBody.setVelocity(0, 0);
      this.telegraphGraphics.clear();
      return;
    }

    if (this.statusEffects.isStaggered()) {
      this.physicsBody.setVelocity(0, 0);
      this.telegraphGraphics.clear();
      const shake = Math.sin(Date.now() * 0.08) > 0 ? 2 : -2;
      this.container.setPosition(Math.round(this.x + shake), Math.round(this.y + 10));
      return;
    }
    if (this.state === 'stagger') {
      this.state = 'recover';
      this.stateTimerMs = 500;
    }

    const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    const speed = this.phase === 2 ? this.def.phase2MoveSpeed : this.def.moveSpeed;
    const paceMult = this.phase === 2 ? 0.78 : 1;

    if (this.state === 'chase') {
      this.telegraphGraphics.clear();
      const angle = Math.atan2(player.y - this.y, player.x - this.x);
      this.physicsBody.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      this.stateTimerMs -= deltaMs;

      if (this.stateTimerMs <= 0 || dist <= 46) {
        this.activePattern = PATTERN_ORDER[this._patternIdx % PATTERN_ORDER.length];
        this._patternIdx += 1;
        this.aimAngle = angle;
        this._chargeHitApplied = false;
        this.state = 'telegraph';
        this.stateTimerMs = Math.round(
          (this.activePattern === 'stone_slam' ? 720 : 640) * paceMult,
        );
        this.physicsBody.setVelocity(0, 0);
      }
    } else if (this.state === 'telegraph') {
      this.physicsBody.setVelocity(0, 0);
      this.stateTimerMs -= deltaMs;
      const total = Math.round((this.activePattern === 'stone_slam' ? 720 : 640) * paceMult);
      const progress = 1 - Math.max(0, this.stateTimerMs / total);
      this._drawTelegraph(progress);

      if (this.stateTimerMs <= 0) {
        this.telegraphGraphics.clear();
        this.state = 'attack';
        this.stateTimerMs = this.activePattern === 'horn_charge' ? 380 : 260;
        this._executeAttack(combatSystem);
      }
    } else if (this.state === 'attack') {
      this.stateTimerMs -= deltaMs;
      if (this.activePattern === 'horn_charge') {
        const cSpeed = this.def.chargeSpeed * (this.phase === 2 ? 1.18 : 1);
        this.physicsBody.setVelocity(Math.cos(this.aimAngle) * cSpeed, Math.sin(this.aimAngle) * cSpeed);
        if (!this._chargeHitApplied && dist <= 24) {
          this._chargeHitApplied = true;
          combatSystem.resolveEnemyAttackOnPlayer({
            damage: this.phase === 2 ? this.def.phase2Damage : this.def.damage,
            sourceX: this.x,
            sourceY: this.y,
            knockback: 185,
            statusEffect: null,
          });
        }
      } else {
        this.physicsBody.setVelocity(0, 0);
      }

      if (this.stateTimerMs <= 0) {
        this.physicsBody.setVelocity(0, 0);
        this.state = 'recover';
        this.stateTimerMs = Math.round(920 * paceMult);
      }
    } else if (this.state === 'recover') {
      this.physicsBody.setVelocity(0, 0);
      this.stateTimerMs -= deltaMs;
      if (this.stateTimerMs <= 0) {
        this.state = 'chase';
        this.stateTimerMs = Math.round(1150 * paceMult);
      }
    }

    // Jaga agar Boss tidak pernah melampaui gerbang selatan arenanya sendiri
    if (this.y > 11.4 * 16) {
      this.physicsAnchor.setY(11.4 * 16);
      if (this.physicsBody && this.physicsBody.velocity.y > 0) {
        this.physicsBody.setVelocityY(0);
      }
    }

    this.container.setPosition(Math.round(this.x), Math.round(this.y + 10));
    if (Math.abs(this.physicsBody.velocity.x) > 5) {
      this.sprite.setFlipX(this.physicsBody.velocity.x > 0);
    }
    this._emitBossHud();
  }

  _drawTelegraph(progress) {
    const g = this.telegraphGraphics;
    g.clear();
    const alpha = 0.22 + progress * 0.52;
    const color = this.phase === 2 ? PALETTE.NODA_VIOLET : 0xf26449;

    if (this.activePattern === 'stone_slam') {
      const r = this.phase === 2 ? 64 : 52;
      g.fillStyle(color, alpha * 0.42);
      g.fillCircle(this.x, this.y, r * progress);
      g.lineStyle(2, color, 0.95);
      g.strokeCircle(this.x, this.y, r);
    } else if (this.activePattern === 'horn_charge') {
      const len = 76;
      const ex = this.x + Math.cos(this.aimAngle) * len;
      const ey = this.y + Math.sin(this.aimAngle) * len;
      g.lineStyle(8, color, alpha);
      g.lineBetween(this.x, this.y, ex, ey);
    } else {
      g.lineStyle(2, PALETTE.NODA_VIOLET, alpha);
      g.strokeCircle(this.x, this.y - 8, 16 + progress * 14);
    }
  }

  _executeAttack(combatSystem) {
    const dmg = this.phase === 2 ? this.def.phase2Damage : this.def.damage;

    if (this.activePattern === 'stone_slam') {
      const r = this.phase === 2 ? 64 : 52;
      combatSystem.feedback.showRingBurst(
        this.x,
        this.y,
        r,
        this.phase === 2 ? PALETTE.NODA_VIOLET : 0xf26449,
        320,
      );
      const dist = Phaser.Math.Distance.Between(this.x, this.y, combatSystem.player.x, combatSystem.player.y);
      if (dist <= r + 8) {
        combatSystem.resolveEnemyAttackOnPlayer({
          damage: dmg,
          sourceX: this.x,
          sourceY: this.y,
          knockback: 165,
          statusEffect: this.phase === 2 ? { type: STATUS_TYPES.NODA, durationMs: 5000 } : null,
        });
      }
    } else if (this.activePattern === 'noda_volley') {
      const offsets = this.phase === 2 ? [-0.55, -0.27, 0, 0.27, 0.55] : [-0.32, 0, 0.32];
      const speed = this.phase === 2 ? 155 : 132;
      for (const delta of offsets) {
        const angle = this.aimAngle + delta;
        combatSystem.spawnProjectile({
          owner: 'enemy',
          textureKey: 'px_proj_spore',
          x: this.x + Math.cos(angle) * 14,
          y: this.y - 6 + Math.sin(angle) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          lifeMs: 1450,
          damage: Math.round(dmg * 0.8),
          knockback: 95,
          radius: 6,
          statusEffect: { type: STATUS_TYPES.NODA, durationMs: 5000 },
        });
      }
    }
  }

  _updateReturningAndRegen(deltaMs) {
    const dt = deltaMs / 1000;
    this.telegraphGraphics.clear();

    // Kembali ke titik tengah altar Boss
    const distHome = Phaser.Math.Distance.Between(this.x, this.y, this.spawnX, this.spawnY);
    if (distHome > 6) {
      const ang = Math.atan2(this.spawnY - this.y, this.spawnX - this.x);
      const retSpeed = this.def.moveSpeed * 1.45;
      this.physicsBody.setVelocity(Math.cos(ang) * retSpeed, Math.sin(ang) * retSpeed);
      this.sprite.setFlipX(Math.cos(ang) > 0);
    } else {
      this.physicsBody.setVelocity(0, 0);
      this.state = 'dormant';
    }
    this.container.setPosition(Math.round(this.x), Math.round(this.y + 10));

    // Pulihkan HP Boss dengan CEPAT (~22% maxHp per detik) saat tidak di arena
    if (this.hp < this.def.maxHp) {
      this.hp = Math.min(this.def.maxHp, this.hp + this.def.maxHp * 0.22 * dt);
      if (this.hp >= this.def.maxHp) {
        this.hp = this.def.maxHp;
        this.stagger = 0;
        if (this.phase !== 1) {
          this.phase = 1;
          this.auraCircle.setFillStyle(PALETTE.NODA_VIOLET, 0.18).setScale(1);
          this.sprite.clearTint();
        }
      }
    }
  }

  _emitBossHud() {
    eventBus.emit(EVENTS.BOSS_HUD_UPDATE, {
      nameKey: this.def.nameKey,
      titleKey: this.def.titleKey,
      hp: Math.ceil(this.hp),
      maxHp: this.def.maxHp,
      stagger: Math.round(this.stagger),
      maxStagger: this.def.maxStagger,
      isStaggered: this.statusEffects.isStaggered(),
      phase: this.phase,
    });
  }

  setDepth(depth) {
    if (this.container && this.container.scene) {
      this.container.setDepth(depth);
    }
  }

  destroy() {
    eventBus.emit(EVENTS.BOSS_HUD_HIDE, {});
    if (this.telegraphGraphics && this.telegraphGraphics.scene) this.telegraphGraphics.destroy();
    if (this.container && this.container.scene) this.container.destroy(true);
    if (this.physicsAnchor && this.physicsAnchor.scene) this.physicsAnchor.destroy();
    this.physicsBody = null;
  }
}
