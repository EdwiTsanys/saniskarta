import { DIRECTIONS } from '../../config/constants.js';

const DODGE_COST = 22;
const DODGE_DURATION_MS = 220;
const DODGE_IFRAME_MS = 320;
const DODGE_COOLDOWN_MS = 460;
const DODGE_SPEED = 255;

/**
 * Mengatur gerak pemain, Dodge Roll (dengan jendela i-frame & Perfect Dodge),
 * perlambatan saat menahan Charged Attack, dan knockback.
 */
export class PlayerController {
  /**
   * @param {import('./Player.js').Player} player
   * @param {import('./PlayerInput.js').PlayerInput} input
   * @param {{ speed?: number }} [options]
   */
  constructor(player, input, options = {}) {
    this.player = player;
    this.input = input;
    this.speed = options.speed ?? 108;
    this.facing = DIRECTIONS.DOWN;

    this.dodgeTimerMs = 0;
    this.iframeTimerMs = 0;
    this.dodgeCooldownMs = 0;
    this.perfectDodgeConsumed = false;
    this._dodgeVec = { x: 0, y: 1 };

    this._knockbackTimerMs = 0;
    this._knockbackVel = { x: 0, y: 0 };

    this._isCharging = false;
  }

  getFacingVector() {
    switch (this.facing) {
      case DIRECTIONS.UP:
        return { x: 0, y: -1 };
      case DIRECTIONS.LEFT:
        return { x: -1, y: 0 };
      case DIRECTIONS.RIGHT:
        return { x: 1, y: 0 };
      default:
        return { x: 0, y: 1 };
    }
  }

  isDodging() {
    return this.dodgeTimerMs > 0;
  }

  isInvulnerable() {
    return this.iframeTimerMs > 0;
  }

  canTriggerPerfectDodge() {
    return this.iframeTimerMs > 0 && !this.perfectDodgeConsumed;
  }

  consumePerfectDodge() {
    this.perfectDodgeConsumed = true;
  }

  setCharging(charging) {
    this._isCharging = Boolean(charging);
  }

  tryStartDodge() {
    if (this.dodgeTimerMs > 0 || this.dodgeCooldownMs > 0) return false;
    if (!this.player.stats.consumeStamina(DODGE_COST)) return 'no_stamina';

    const move = this.input.getMovementVector();
    if (move.x !== 0 || move.y !== 0) {
      this._dodgeVec = { x: move.x, y: move.y };
      this._updateFacingFromVector(move);
    } else {
      this._dodgeVec = this.getFacingVector();
    }

    this.dodgeTimerMs = DODGE_DURATION_MS;
    this.iframeTimerMs = DODGE_IFRAME_MS;
    this.dodgeCooldownMs = DODGE_COOLDOWN_MS;
    this.perfectDodgeConsumed = false;
    this.player.visual.setDodgeVisual(true);
    this._spawnFootDust(0x9ef5e6, 3.2);
    return true;
  }

  _spawnFootDust(color = 0xd8cdb2, radius = 2.2) {
    const scene = this.player?.scene;
    if (!scene?.add || !scene?.tweens) return;
    const fx = Math.round(this.player.x + (Math.random() * 4 - 2));
    const fy = Math.round(this.player.y + 3);
    const puff = scene.add.circle(fx, fy, radius, color, 0.45).setDepth(12);
    scene.tweens.add({
      targets: puff,
      scale: 2.0,
      alpha: 0,
      y: fy - 3,
      duration: 260,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (puff && puff.scene) puff.destroy();
      },
    });
  }

  applyKnockback(vx, vy, durationMs = 150) {
    this._knockbackVel = { x: vx, y: vy };
    this._knockbackTimerMs = durationMs;
  }

  grantBriefInvulnerability(durationMs = 450) {
    this.iframeTimerMs = Math.max(this.iframeTimerMs, durationMs);
    this.perfectDodgeConsumed = true;
  }

  resetCombatStates() {
    this.dodgeTimerMs = 0;
    this.iframeTimerMs = 0;
    this.dodgeCooldownMs = 0;
    this._knockbackTimerMs = 0;
    this._isCharging = false;
    this.player.visual?.setDodgeVisual(false);
    this.player.visual?.setChargeGlow(false);
  }

  _updateFacingFromVector(vec) {
    if (Math.abs(vec.x) > Math.abs(vec.y)) {
      this.facing = vec.x < 0 ? DIRECTIONS.LEFT : DIRECTIONS.RIGHT;
    } else {
      this.facing = vec.y < 0 ? DIRECTIONS.UP : DIRECTIONS.DOWN;
    }
  }

  update(deltaMs) {
    const body = this.player.physicsBody;
    if (!body) return;

    if (this.dodgeCooldownMs > 0) {
      this.dodgeCooldownMs = Math.max(0, this.dodgeCooldownMs - deltaMs);
    }

    if (this.iframeTimerMs > 0) {
      this.iframeTimerMs = Math.max(0, this.iframeTimerMs - deltaMs);
      if (this.iframeTimerMs === 0) {
        this.player.visual.setDodgeVisual(false);
      }
    }

    if (this._knockbackTimerMs > 0) {
      this._knockbackTimerMs = Math.max(0, this._knockbackTimerMs - deltaMs);
      body.setVelocity(this._knockbackVel.x, this._knockbackVel.y);
      this.player.syncVisual(this.facing, false);
      return;
    }

    if (this.dodgeTimerMs > 0) {
      this.dodgeTimerMs = Math.max(0, this.dodgeTimerMs - deltaMs);
      body.setVelocity(this._dodgeVec.x * DODGE_SPEED, this._dodgeVec.y * DODGE_SPEED);
      this.player.syncVisual(this.facing, true);
      return;
    }

    const vec = this.input.getMovementVector();
    const isMoving = vec.x !== 0 || vec.y !== 0;
    const speedMult = this._isCharging ? 0.55 : 1;

    body.setVelocity(vec.x * this.speed * speedMult, vec.y * this.speed * speedMult);

    if (isMoving) {
      this._updateFacingFromVector(vec);
      this._dustAccumMs = (this._dustAccumMs || 0) + deltaMs;
      if (this._dustAccumMs >= 240) {
        this._dustAccumMs = 0;
        this._spawnFootDust();
      }
    } else {
      this._dustAccumMs = 160;
    }

    this.player.syncVisual(this.facing, isMoving);
  }
}
