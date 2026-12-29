import Phaser from 'phaser';

/**
 * EnemyAI: state machine musuh dasar (idle, patrol, chase, telegraph, attack, recover, stagger).
 * Seluruh serangan memiliki telegraph visual yang jelas agar pemain dapat membaca pola & Perfect Dodge.
 */
export class EnemyAI {
  /**
   * @param {import('./EnemyBase.js').EnemyBase} enemy
   */
  constructor(enemy) {
    this.enemy = enemy;
    this.reset();
  }

  reset() {
    this.state = 'idle';
    this.stateTimerMs = 800;
    this.calmTimerMs = 0;
    this.patrolTarget = { x: this.enemy.spawnX, y: this.enemy.spawnY };
    this.aimAngle = 0;
    this._attackHitApplied = false;
  }

  setCalmTimer(ms = 3000) {
    this.calmTimerMs = Math.max(this.calmTimerMs || 0, ms);
  }

  interruptToStagger() {
    this.state = 'stagger';
    this.enemy.telegraphGraphics.clear();
    if (this.enemy.physicsBody) {
      this.enemy.physicsBody.setVelocity(0, 0);
    }
  }

  update(deltaMs, player, combatSystem) {
    const e = this.enemy;
    const def = e.def;
    const body = e.physicsBody;
    if (!body) return;

    if (this.calmTimerMs > 0) {
      this.calmTimerMs = Math.max(0, this.calmTimerMs - deltaMs);
    }

    const playerSafe =
      player.stats.isDead() ||
      Boolean(combatSystem?.isPlayerSafeFromAggro?.()) ||
      Boolean(combatSystem?.isPlayerRespawnProtected?.()) ||
      this.calmTimerMs > 0;

    if (playerSafe && this.state !== 'idle' && this.state !== 'patrol' && this.state !== 'returning') {
      e.telegraphGraphics.clear();
      // Jika sedang di dekat Prasasti / pemain aman, monster cuek dan jalan pulang ke titik spawn
      const distHome = Phaser.Math.Distance.Between(e.x, e.y, e.spawnX, e.spawnY);
      if (distHome > 12) {
        this.state = 'returning';
      } else {
        this.state = 'idle';
        this.stateTimerMs = 900;
        body.setVelocity(0, 0);
      }
      return;
    }

    // State 'returning': monster cuek, berjalan pulang ke wilayah spawnnya (tidak aggro sementara!)
    if (this.state === 'returning') {
      e.telegraphGraphics.clear();
      const distHome = Phaser.Math.Distance.Between(e.x, e.y, e.spawnX, e.spawnY);
      if (distHome <= 10) {
        body.setVelocity(0, 0);
        this.state = 'idle';
        this.stateTimerMs = 1100;
        return;
      }
      const angle = Math.atan2(e.spawnY - e.y, e.spawnX - e.x);
      const retMult = def.isElite ? 1.45 : 1.15;
      body.setVelocity(Math.cos(angle) * def.moveSpeed * retMult, Math.sin(angle) * def.moveSpeed * retMult);
      return;
    }

    // Jika sedang Stagger, diam total hingga status berakhir
    if (e.statusEffects.isStaggered()) {
      body.setVelocity(0, 0);
      e.telegraphGraphics.clear();
      this.state = 'stagger';
      return;
    }
    if (this.state === 'stagger') {
      this.state = 'recover';
      this.stateTimerMs = 450;
    }

    const distToPlayer = Phaser.Math.Distance.Between(e.x, e.y, player.x, player.y);
    const distFromHome = Phaser.Math.Distance.Between(e.x, e.y, e.spawnX, e.spawnY);
    const distPlayerFromHome = Phaser.Math.Distance.Between(player.x, player.y, e.spawnX, e.spawnY);

    if (this.state === 'idle') {
      body.setVelocity(0, 0);
      e.telegraphGraphics.clear();
      const playerInTerritory = distPlayerFromHome <= def.leashRange + 16;
      if (distToPlayer <= def.aggroRange && playerInTerritory && !playerSafe) {
        this.state = 'chase';
        return;
      }
      this.stateTimerMs -= deltaMs;
      if (this.stateTimerMs <= 0) {
        const angle = Math.random() * Math.PI * 2;
        const r = Phaser.Math.Between(16, 36);
        this.patrolTarget = {
          x: e.spawnX + Math.cos(angle) * r,
          y: e.spawnY + Math.sin(angle) * r,
        };
        this.state = 'patrol';
        this.stateTimerMs = 2000;
      }
      return;
    }

    if (this.state === 'patrol') {
      e.telegraphGraphics.clear();
      const playerInTerritory = distPlayerFromHome <= def.leashRange + 16;
      if (distToPlayer <= def.aggroRange && playerInTerritory && !playerSafe) {
        this.state = 'chase';
        return;
      }
      const distTarget = Phaser.Math.Distance.Between(e.x, e.y, this.patrolTarget.x, this.patrolTarget.y);
      this.stateTimerMs -= deltaMs;
      if (distTarget < 6 || this.stateTimerMs <= 0) {
        this.state = 'idle';
        this.stateTimerMs = Phaser.Math.Between(900, 1800);
        body.setVelocity(0, 0);
        return;
      }
      const angle = Math.atan2(this.patrolTarget.y - e.y, this.patrolTarget.x - e.x);
      body.setVelocity(Math.cos(angle) * def.moveSpeed * 0.65, Math.sin(angle) * def.moveSpeed * 0.65);
      return;
    }

    if (this.state === 'chase') {
      e.telegraphGraphics.clear();
      // Jika pemain kabur dari wilayah monster ATAU monster tidak diserang lagi cukup lama di luar jangkauan dekat -> cuek & pulang!
      const neglectedLong =
        (e._timeSinceDamagedMs ?? 0) >= (def.isElite ? 6000 : 7000) &&
        distToPlayer > def.attackRange + 32;
      const escapedTerritory =
        distFromHome > def.leashRange ||
        distPlayerFromHome > def.leashRange + 26 ||
        distToPlayer > def.aggroRange * 1.55;

      if (player.stats.isDead() || escapedTerritory || neglectedLong) {
        this.state = 'returning';
        return;
      }

      if (distToPlayer <= def.attackRange) {
        this.aimAngle = Math.atan2(player.y - e.y, player.x - e.x);
        this.state = 'telegraph';
        this.stateTimerMs = def.telegraphMs;
        this._attackHitApplied = false;
        body.setVelocity(0, 0);
        return;
      }

      const angle = Math.atan2(player.y - e.y, player.x - e.x);
      body.setVelocity(Math.cos(angle) * def.moveSpeed, Math.sin(angle) * def.moveSpeed);
      return;
    }

    if (this.state === 'telegraph') {
      body.setVelocity(0, 0);
      this.stateTimerMs -= deltaMs;
      const progress = 1 - Math.max(0, this.stateTimerMs / def.telegraphMs);
      this._drawTelegraph(progress);

      if (this.stateTimerMs <= 0) {
        e.telegraphGraphics.clear();
        this.state = 'attack';
        this.stateTimerMs = def.attackDurationMs;
        this._executeAttackStart(combatSystem);
      }
      return;
    }

    if (this.state === 'attack') {
      this.stateTimerMs -= deltaMs;
      if (def.attackKind === 'charge') {
        body.setVelocity(
          Math.cos(this.aimAngle) * def.chargeSpeed,
          Math.sin(this.aimAngle) * def.chargeSpeed,
        );
        if (!this._attackHitApplied && distToPlayer <= 16) {
          this._attackHitApplied = true;
          combatSystem.resolveEnemyAttackOnPlayer({
            damage: def.damage,
            sourceX: e.x,
            sourceY: e.y,
            knockback: 150,
            statusEffect: def.statusOnHit,
          });
        }
      } else {
        body.setVelocity(0, 0);
      }

      if (this.stateTimerMs <= 0) {
        body.setVelocity(0, 0);
        this.state = 'recover';
        this.stateTimerMs = def.recoverMs;
      }
      return;
    }

    if (this.state === 'recover') {
      body.setVelocity(0, 0);
      e.telegraphGraphics.clear();
      this.stateTimerMs -= deltaMs;
      if (this.stateTimerMs <= 0) {
        this.state = distToPlayer <= def.aggroRange * 1.3 ? 'chase' : 'idle';
        this.stateTimerMs = 600;
      }
    }
  }

  _drawTelegraph(progress) {
    const e = this.enemy;
    const def = e.def;
    const g = e.telegraphGraphics;
    g.clear();

    const alpha = 0.22 + progress * 0.48;
    if (def.attackKind === 'aoe_pulse') {
      const r = def.aoeRadius ?? 34;
      g.fillStyle(def.telegraphColor, alpha * 0.45);
      g.fillCircle(e.x, e.y, r * progress);
      g.lineStyle(2, def.telegraphColor, 0.9);
      g.strokeCircle(e.x, e.y, r);
    } else if (def.attackKind === 'charge') {
      const len = 36;
      const ex = e.x + Math.cos(this.aimAngle) * len;
      const ey = e.y + Math.sin(this.aimAngle) * len;
      g.lineStyle(5, def.telegraphColor, alpha);
      g.lineBetween(e.x, e.y, ex, ey);
      g.fillStyle(0xffffff, alpha);
      g.fillCircle(ex, ey, 3);
    } else if (def.attackKind === 'ranged_bolt') {
      g.lineStyle(1, def.telegraphColor, alpha);
      g.lineBetween(
        e.x,
        e.y - 6,
        e.x + Math.cos(this.aimAngle) * 26,
        e.y - 6 + Math.sin(this.aimAngle) * 26,
      );
      g.fillStyle(def.telegraphColor, alpha);
      g.fillCircle(e.x, e.y - 6, 4 + progress * 4);
    }
  }

  _executeAttackStart(combatSystem) {
    const e = this.enemy;
    const def = e.def;

    if (def.attackKind === 'aoe_pulse') {
      const r = def.aoeRadius ?? 34;
      combatSystem.feedback.showRingBurst(e.x, e.y, r, def.telegraphColor, 260);
      const dist = Phaser.Math.Distance.Between(e.x, e.y, combatSystem.player.x, combatSystem.player.y);
      if (dist <= r + 6) {
        combatSystem.resolveEnemyAttackOnPlayer({
          damage: def.damage,
          sourceX: e.x,
          sourceY: e.y,
          knockback: 115,
          statusEffect: def.statusOnHit,
        });
      }
    } else if (def.attackKind === 'ranged_bolt') {
      combatSystem.spawnProjectile({
        owner: 'enemy',
        textureKey: 'px_proj_spore',
        x: e.x + Math.cos(this.aimAngle) * 8,
        y: e.y - 5 + Math.sin(this.aimAngle) * 8,
        vx: Math.cos(this.aimAngle) * (def.projectileSpeed ?? 135),
        vy: Math.sin(this.aimAngle) * (def.projectileSpeed ?? 135),
        lifeMs: 1150,
        damage: def.damage,
        knockback: 85,
        radius: 5,
        statusEffect: def.statusOnHit,
      });
    }
  }
}
