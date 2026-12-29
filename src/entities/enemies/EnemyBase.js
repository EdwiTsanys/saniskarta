import Phaser from 'phaser';
import { PALETTE, STATUS_TYPES } from '../../config/constants.js';
import { StatusEffectSystem } from '../../systems/StatusEffectSystem.js';
import { EnemyAI } from './EnemyAI.js';
import { ensureEnemyTextures } from './EnemySpriteGenerator.js';

const STATUS_DOT_COLORS = {
  [STATUS_TYPES.POISON]: PALETTE.POISON_GREEN,
  [STATUS_TYPES.BURN]: PALETTE.BURN_ORANGE,
  [STATUS_TYPES.STAGGER]: PALETTE.STAGGER_GOLD,
  [STATUS_TYPES.NODA]: PALETTE.NODA_VIOLET,
};

/**
 * EnemyBase: entitas musuh dasar dengan HP, Stagger Gauge, StatusEffectSystem,
 * telegraph visual, AI state machine, dan respawn otomatis untuk area latihan.
 */
export class EnemyBase {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} def
   * @param {number} spawnX
   * @param {number} spawnY
   */
  constructor(scene, def, spawnX, spawnY) {
    this.scene = scene;
    this.def = def;
    this.spawnX = spawnX;
    this.spawnY = spawnY;

    ensureEnemyTextures(scene);

    this.hp = def.maxHp;
    this.stagger = 0;
    this._alive = true;
    this._respawnTimerMs = 0;
    this._knockbackTimerMs = 0;
    this._knockbackVel = { x: 0, y: 0 };
    this._timeSinceDamagedMs = 99999;

    this.statusEffects = new StatusEffectSystem();

    // Physics anchor di kaki musuh
    this.physicsAnchor = scene.add.zone(spawnX, spawnY, 14, 10);
    scene.physics.add.existing(this.physicsAnchor);
    /** @type {Phaser.Physics.Arcade.Body} */
    this.physicsBody = this.physicsAnchor.body;
    this.physicsBody.setSize(14, 10);
    this.physicsBody.setCollideWorldBounds(true);

    // Visual container
    this.container = scene.add.container(spawnX, spawnY + 5);
    this.sprite = scene.add.image(0, 0, def.textureKey).setOrigin(0.5, 0.92);

    // Bar HP & Stagger mini di atas kepala musuh
    this.barGraphics = scene.add.graphics();
    this.container.add([this.sprite, this.barGraphics]);

    // Telegraph graphics terpisah pada layer lantai
    this.telegraphGraphics = scene.add.graphics().setDepth(8);

    this.ai = new EnemyAI(this);
    this._redrawOverheadBar();
  }

  get x() {
    return this.physicsAnchor.x;
  }

  get y() {
    return this.physicsAnchor.y;
  }

  getFootY() {
    return this.physicsAnchor.y + 5;
  }

  isAlive() {
    return this._alive;
  }

  getHitboxRect() {
    return new Phaser.Geom.Rectangle(this.x - 10, this.y - 14, 20, 18);
  }

  applyStatus(effect) {
    if (!this._alive || !effect) return;
    this.statusEffects.apply(effect);
    this._redrawOverheadBar();
  }

  receiveDamage(rawAmount, { stagger = 0, knockback = 90, sourceX = this.x, sourceY = this.y } = {}) {
    if (!this._alive || rawAmount <= 0) return null;

    const mult = this.statusEffects.getDamageTakenMultiplier();
    const damage = Math.max(1, Math.round(rawAmount * mult));
    this.hp = Math.max(0, this.hp - damage);
    this._timeSinceDamagedMs = 0;
    // Jika sedang berjalan pulang/idle lalu diserang lagi, langsung waspada kembali
    if (this.ai && (this.ai.state === 'idle' || this.ai.state === 'patrol')) {
      this.ai.state = 'chase';
    }

    // Flash putih saat kena pukul
    this.sprite.setTint(0xffffff);
    this.scene.time.delayedCall(95, () => {
      if (this.sprite && this.sprite.scene) this.sprite.clearTint();
    });

    // Knockback
    if (knockback > 0) {
      const angle = Math.atan2(this.y - sourceY, this.x - sourceX);
      this._knockbackVel = { x: Math.cos(angle) * knockback, y: Math.sin(angle) * knockback };
      this._knockbackTimerMs = 130;
    }

    // Stagger buildup
    let justStaggered = false;
    if (stagger > 0 && !this.statusEffects.isStaggered()) {
      this.stagger += stagger;
      if (this.stagger >= this.def.maxStagger) {
        this.stagger = 0;
        justStaggered = true;
        this.statusEffects.apply({ type: STATUS_TYPES.STAGGER, durationMs: 1500 });
        this.ai.interruptToStagger();
      }
    }

    const defeated = this.hp <= 0;
    if (defeated) {
      this._handleDefeat();
    } else {
      this._redrawOverheadBar();
    }

    return { damage, justStaggered, defeated };
  }

  _handleDefeat() {
    this._alive = false;
    this._respawnTimerMs = this.def.respawnMs ?? 12000;
    this.statusEffects.clearAll();
    this.telegraphGraphics.clear();
    this.container.setVisible(false);
    if (this.physicsBody) {
      this.physicsBody.setVelocity(0, 0);
      this.physicsBody.enable = false;
    }
  }

  _respawn() {
    this._alive = true;
    this.hp = this.def.maxHp;
    this.stagger = 0;
    this.statusEffects.clearAll();
    this._knockbackTimerMs = 0;
    this._timeSinceDamagedMs = 99999;
    this.physicsAnchor.setPosition(this.spawnX, this.spawnY);
    if (this.physicsBody) {
      this.physicsBody.enable = true;
      this.physicsBody.reset(this.spawnX, this.spawnY);
      this.physicsBody.setVelocity(0, 0);
    }
    this.ai.reset();
    this.container.setPosition(this.spawnX, this.spawnY + 5).setVisible(true);
    this._redrawOverheadBar();
  }

  update(deltaMs, player, combatSystem) {
    if (!this._alive) {
      this._respawnTimerMs -= deltaMs;
      if (this._respawnTimerMs <= 0) {
        this._respawn();
      }
      return;
    }

    // Status ticks (Poison / Burn)
    this.statusEffects.update(deltaMs, (amount, statusType) => {
      if (!this._alive) return;
      this.hp = Math.max(0, this.hp - amount);
      this._timeSinceDamagedMs = 0;
      combatSystem.feedback.showFloatingText(this.x, this.y - 20, `${amount}`, {
        color: statusType === STATUS_TYPES.BURN ? '#f27d3b' : '#67d156',
        fontSize: '9px',
      });
      if (this.hp <= 0) {
        this._handleDefeat();
      }
    });

    if (!this._alive) return;

    this._timeSinceDamagedMs += deltaMs;

    // Stagger decay pelan saat tidak diganggu
    if (this.stagger > 0 && !this.statusEffects.isStaggered()) {
      this.stagger = Math.max(0, this.stagger - 4 * (deltaMs / 1000));
    }

    if (this._knockbackTimerMs > 0) {
      this._knockbackTimerMs = Math.max(0, this._knockbackTimerMs - deltaMs);
      this.physicsBody.setVelocity(this._knockbackVel.x, this._knockbackVel.y);
      this.telegraphGraphics.clear();
    } else {
      this.ai.update(deltaMs, player, combatSystem);
    }

    // Regenerasi HP otomatis saat monster cuek / pulang ke wilayahnya & tidak diserang:
    // - Mini-Boss / Elite (isElite): pulih CEPAT (~18% maxHp/detik, mirip Boss)
    // - Monster biasa: pulih PELAN (~4.5% maxHp/detik) setelah ~4.5 detik tidak diserang
    const isDisengaged =
      this.ai.state === 'returning' ||
      this.ai.state === 'idle' ||
      this.ai.state === 'patrol';
    if (this.hp < this.def.maxHp && isDisengaged) {
      const dt = deltaMs / 1000;
      if (this.def.isElite) {
        if (this.ai.state === 'returning' || this._timeSinceDamagedMs >= 1800) {
          this.hp = Math.min(this.def.maxHp, this.hp + this.def.maxHp * 0.18 * dt);
        }
      } else if (this._timeSinceDamagedMs >= 4500) {
        this.hp = Math.min(this.def.maxHp, this.hp + this.def.maxHp * 0.045 * dt);
      }
    }

    // Sinkronkan posisi visual & getaran ringan saat Stagger
    const shakeX = this.statusEffects.isStaggered() ? (Math.sin(Date.now() * 0.06) > 0 ? 1 : -1) : 0;
    this.container.setPosition(Math.round(this.x + shakeX), Math.round(this.y + 5));

    // Arah hadap sprite
    if (Math.abs(this.physicsBody.velocity.x) > 4) {
      this.sprite.setFlipX(this.physicsBody.velocity.x > 0);
    }

    this._redrawOverheadBar();
  }

  _redrawOverheadBar() {
    if (!this.barGraphics || !this.barGraphics.scene) return;
    this.barGraphics.clear();

    const w = 22;
    const x = -w / 2;
    const y = -24;

    // Latar gelap
    this.barGraphics.fillStyle(0x0a1211, 0.85);
    this.barGraphics.fillRect(x - 1, y - 1, w + 2, 6);

    // HP Bar
    const hpRatio = Math.max(0, this.hp / this.def.maxHp);
    this.barGraphics.fillStyle(PALETTE.HP_RED, 1);
    this.barGraphics.fillRect(x, y, Math.ceil(w * hpRatio), 3);

    // Stagger Gauge tipis di bawah HP
    const stRatio = this.statusEffects.isStaggered()
      ? 1
      : Math.min(1, this.stagger / this.def.maxStagger);
    this.barGraphics.fillStyle(PALETTE.STAGGER_GOLD, 1);
    this.barGraphics.fillRect(x, y + 3, Math.ceil(w * stRatio), 1);

    // Titik warna status aktif
    const activeStatuses = this.statusEffects.getActiveList();
    activeStatuses.forEach((st, idx) => {
      const color = STATUS_DOT_COLORS[st.type] ?? 0xffffff;
      this.barGraphics.fillStyle(color, 1);
      this.barGraphics.fillRect(x + idx * 5, y - 5, 3, 3);
    });
  }

  setDepth(depth) {
    if (this.container && this.container.scene) {
      this.container.setDepth(depth);
    }
  }

  /**
   * Mengembalikan musuh ke titik spawn & status tenang saat karakter pemain dikalahkan,
   * agar monster tidak langsung mengejar/menyerang ulang setelah respawn.
   */
  resetAfterPlayerDefeat() {
    if (!this._alive) return;
    this._knockbackTimerMs = 0;
    this._knockbackVel = { x: 0, y: 0 };
    this.stagger = 0;
    this.statusEffects.clearAll();
    if (this.telegraphGraphics && this.telegraphGraphics.scene) {
      this.telegraphGraphics.clear();
    }
    this.physicsAnchor.setPosition(this.spawnX, this.spawnY);
    if (this.physicsBody) {
      this.physicsBody.reset(this.spawnX, this.spawnY);
      this.physicsBody.setVelocity(0, 0);
    }
    if (this.container && this.container.scene) {
      this.container.setPosition(Math.round(this.spawnX), Math.round(this.spawnY + 5));
    }
    this.ai.reset();
    this.ai.setCalmTimer(3000);
    this._redrawOverheadBar();
  }

  destroy() {
    if (this.telegraphGraphics && this.telegraphGraphics.scene) {
      this.telegraphGraphics.destroy();
    }
    if (this.container && this.container.scene) {
      this.container.destroy(true);
    }
    if (this.physicsAnchor && this.physicsAnchor.scene) {
      this.physicsAnchor.destroy();
    }
    this.physicsBody = null;
  }
}
