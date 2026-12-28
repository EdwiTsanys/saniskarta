import { DIRECTIONS } from '../../config/constants.js';
import { ensureLayeredPlayerTextures } from './LayeredSpriteGenerator.js';
import { ensureCombatTextures } from './WeaponVisualGenerator.js';

const WEAPON_TEXTURES = {
  sword: 'px_weapon_sword',
  keris: 'px_weapon_keris',
  spear: 'px_weapon_spear',
  bow: 'px_weapon_bow',
};

/**
 * LayeredSprite: menyusun sprite karakter dari lapisan terpisah
 * (shadow -> body -> outfit -> hair -> headgear -> weapon).
 * Perubahan perlengkapan (senjata & pelindung kepala) langsung terlihat di kanvas.
 */
export class LayeredSprite {
  constructor(scene, x, y, appearance, options = {}) {
    this.scene = scene;
    this.appearance = { ...appearance };
    this.direction = DIRECTIONS.DOWN;
    this.isMoving = false;
    this._currentAnimSuffix = null;
    this._swinging = false;
    this._weaponType = options.weaponType || 'sword';
    this._showWeapon = Boolean(options.showWeapon);

    this.keys = ensureLayeredPlayerTextures(scene, this.appearance);
    if (this._showWeapon) {
      ensureCombatTextures(scene);
    }

    this.container = scene.add.container(x, y);
    this.shadow = scene.add.image(0, -1, 'px_char_shadow').setOrigin(0.5, 0.5);

    this.chargeRing = scene.add
      .circle(0, -10, 12, 0xf4c96b, 0.25)
      .setStrokeStyle(1, 0x4de1c1, 0.9)
      .setVisible(false);

    this.bodySprite = scene.add.sprite(0, 0, this.keys.bodyKey, 0).setOrigin(0.5, 0.96);
    this.outfitSprite = scene.add.sprite(0, 0, this.keys.outfitKey, 0).setOrigin(0.5, 0.96);
    this.hairSprite = scene.add.sprite(0, 0, this.keys.hairKey, 0).setOrigin(0.5, 0.96);

    // Lapisan visual pelindung kepala (ikat kepala / tudung Nusantara)
    this.headgearGraphics = scene.add.graphics().setVisible(false);

    const weaponTex = WEAPON_TEXTURES[this._weaponType] || WEAPON_TEXTURES.sword;
    this.weaponSprite = scene.add
      .image(7, -8, this._showWeapon ? weaponTex : this.keys.bodyKey)
      .setOrigin(0.5, 0.8)
      .setVisible(this._showWeapon);

    this.container.add([
      this.shadow,
      this.chargeRing,
      this.bodySprite,
      this.outfitSprite,
      this.hairSprite,
      this.headgearGraphics,
      this.weaponSprite,
    ]);

    this._positionWeaponIdle(DIRECTIONS.DOWN);
    this.playState(DIRECTIONS.DOWN, false, true);
  }

  setAppearance(appearance) {
    this.appearance = { ...this.appearance, ...appearance };
    this.keys = ensureLayeredPlayerTextures(this.scene, this.appearance);
    this.playState(this.direction, this.isMoving, true);
  }

  setHeadgearVisual(hexColor) {
    if (!this.headgearGraphics || !this.headgearGraphics.scene) return;
    this.headgearGraphics.clear();
    if (!hexColor) {
      this.headgearGraphics.setVisible(false);
      return;
    }
    const colorInt = Number.parseInt(hexColor.replace('#', ''), 16);
    // Ikat kepala / tudung pixel-art tepat di dahi karakter
    this.headgearGraphics.fillStyle(0x1a1414, 1);
    this.headgearGraphics.fillRect(-6, -21, 12, 4);
    this.headgearGraphics.fillStyle(colorInt, 1);
    this.headgearGraphics.fillRect(-5, -20, 10, 2);
    this.headgearGraphics.fillStyle(0xf4c96b, 1);
    this.headgearGraphics.fillRect(-1, -20, 2, 2); // ornamen emas tengah
    this.headgearGraphics.setVisible(true);
  }

  setWeaponType(weaponType) {
    if (!this._showWeapon) return;
    ensureCombatTextures(this.scene);
    this._weaponType = weaponType;
    const tex = WEAPON_TEXTURES[weaponType] || WEAPON_TEXTURES.sword;
    this.weaponSprite.setTexture(tex).setVisible(true);
    this._positionWeaponIdle(this.direction);
  }

  _positionWeaponIdle(dir) {
    if (!this._showWeapon || this._swinging) return;

    if (dir === DIRECTIONS.DOWN) {
      this.weaponSprite.setPosition(7, -6).setAngle(22).setFlipX(false);
      this.container.bringToTop(this.weaponSprite);
    } else if (dir === DIRECTIONS.UP) {
      this.weaponSprite.setPosition(-7, -9).setAngle(-20).setFlipX(true);
      this.container.moveBelow(this.weaponSprite, this.bodySprite);
    } else if (dir === DIRECTIONS.LEFT) {
      this.weaponSprite.setPosition(-6, -7).setAngle(-55).setFlipX(true);
      this.container.bringToTop(this.weaponSprite);
    } else {
      this.weaponSprite.setPosition(6, -7).setAngle(55).setFlipX(false);
      this.container.bringToTop(this.weaponSprite);
    }
  }

  triggerWeaponSwing(direction, weaponType, isCharged = false) {
    if (!this._showWeapon || !this.weaponSprite || !this.weaponSprite.scene) return;
    this._swinging = true;
    this.scene.tweens.killTweensOf(this.weaponSprite);
    this.container.bringToTop(this.weaponSprite);

    const scaleBoost = isCharged ? 1.3 : 1.05;
    this.weaponSprite.setScale(scaleBoost);

    if (weaponType === 'spear') {
      const dx = direction === DIRECTIONS.LEFT ? -12 : direction === DIRECTIONS.RIGHT ? 12 : 0;
      const dy = direction === DIRECTIONS.UP ? -14 : direction === DIRECTIONS.DOWN ? 10 : -8;
      const angle =
        direction === DIRECTIONS.RIGHT
          ? 90
          : direction === DIRECTIONS.LEFT
            ? -90
            : direction === DIRECTIONS.DOWN
              ? 180
              : 0;
      this.weaponSprite.setPosition(dx * 0.35, -8 + dy * 0.2).setAngle(angle);
      this.scene.tweens.add({
        targets: this.weaponSprite,
        x: dx,
        y: -8 + dy,
        duration: 95,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this._swinging = false;
          if (this.weaponSprite?.scene) {
            this.weaponSprite.setScale(1);
            this._positionWeaponIdle(this.direction);
          }
        },
      });
      return;
    }

    if (weaponType === 'bow') {
      const dx = direction === DIRECTIONS.LEFT ? -8 : direction === DIRECTIONS.RIGHT ? 8 : 0;
      const dy = direction === DIRECTIONS.UP ? -11 : direction === DIRECTIONS.DOWN ? -4 : -8;
      const angle =
        direction === DIRECTIONS.RIGHT
          ? 0
          : direction === DIRECTIONS.LEFT
            ? 180
            : direction === DIRECTIONS.DOWN
              ? 90
              : -90;
      this.weaponSprite.setPosition(dx, dy).setAngle(angle);
      this.scene.tweens.add({
        targets: this.weaponSprite,
        scaleX: scaleBoost * 1.15,
        duration: 120,
        yoyo: true,
        onComplete: () => {
          this._swinging = false;
          if (this.weaponSprite?.scene) {
            this.weaponSprite.setScale(1);
            this._positionWeaponIdle(this.direction);
          }
        },
      });
      return;
    }

    const startAngle =
      direction === DIRECTIONS.RIGHT
        ? -35
        : direction === DIRECTIONS.LEFT
          ? -145
          : direction === DIRECTIONS.DOWN
            ? 105
            : -75;
    const endAngle = startAngle + (direction === DIRECTIONS.LEFT ? -110 : 110);
    const ox = direction === DIRECTIONS.LEFT ? -7 : direction === DIRECTIONS.RIGHT ? 7 : 0;
    const oy = direction === DIRECTIONS.UP ? -12 : -7;

    this.weaponSprite.setPosition(ox, oy).setAngle(startAngle);
    this.scene.tweens.add({
      targets: this.weaponSprite,
      angle: endAngle,
      duration: weaponType === 'keris' ? 115 : 155,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this._swinging = false;
        if (this.weaponSprite?.scene) {
          this.weaponSprite.setScale(1);
          this._positionWeaponIdle(this.direction);
        }
      },
    });
  }

  setChargeGlow(active, ready = false) {
    if (!this.chargeRing || !this.chargeRing.scene) return;
    this.chargeRing.setVisible(active);
    if (active) {
      this.chargeRing.setFillStyle(ready ? 0x4de1c1 : 0xf4c96b, ready ? 0.34 : 0.18);
      this.chargeRing.setScale(ready ? 1.15 : 0.9);
    }
  }

  setDodgeVisual(active) {
    const alpha = active ? 0.55 : 1;
    this.bodySprite.setAlpha(alpha);
    this.outfitSprite.setAlpha(alpha);
    this.hairSprite.setAlpha(alpha);
    this.headgearGraphics.setAlpha(alpha);
    if (this._showWeapon) {
      this.weaponSprite.setAlpha(alpha);
    }
  }

  flashHit(color = 0xff7777) {
    const targets = [this.bodySprite, this.outfitSprite, this.hairSprite];
    for (const s of targets) {
      s.setTint(color);
    }
    this.scene.time.delayedCall(120, () => {
      for (const s of targets) {
        if (s && s.scene) s.clearTint();
      }
    });
  }

  playState(direction, isMoving, force = false) {
    const nextSuffix = `${isMoving ? 'walk' : 'idle'}_${direction}`;
    if (!force && this._currentAnimSuffix === nextSuffix) {
      return;
    }

    this.direction = direction;
    this.isMoving = isMoving;
    this._currentAnimSuffix = nextSuffix;

    this.bodySprite.play(`${this.keys.bodyKey}_${nextSuffix}`, true);
    this.outfitSprite.play(`${this.keys.outfitKey}_${nextSuffix}`, true);
    this.hairSprite.play(`${this.keys.hairKey}_${nextSuffix}`, true);
    this._positionWeaponIdle(direction);
  }

  setScale(scale) {
    this.container.setScale(scale);
    return this;
  }

  setPosition(x, y) {
    this.container.setPosition(Math.round(x), Math.round(y));
    return this;
  }

  setDepth(depth) {
    this.container.setDepth(depth);
    return this;
  }

  destroy() {
    if (this.container && this.container.scene) {
      this.container.destroy(true);
    }
  }
}
