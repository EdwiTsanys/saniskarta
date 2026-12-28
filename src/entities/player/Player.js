import { LayeredSprite } from './LayeredSprite.js';
import { PlayerController } from './PlayerController.js';
import { PlayerInput } from './PlayerInput.js';
import { PlayerStats } from './PlayerStats.js';

/**
 * Entitas Pemain utama terhubung penuh dengan EquipmentSystem & PlayerStats.
 */
export class Player {
  constructor(scene, x, y, saveData, equipmentSystem = null) {
    this.scene = scene;
    this.equipmentSystem = equipmentSystem;
    const appearance = saveData?.player?.appearance || {};

    this.stats = new PlayerStats(saveData, equipmentSystem);

    this.physicsAnchor = scene.add.zone(x, y, 10, 8);
    scene.physics.add.existing(this.physicsAnchor);

    /** @type {Phaser.Physics.Arcade.Body} */
    this.physicsBody = this.physicsAnchor.body;
    this.physicsBody.setSize(10, 8);
    this.physicsBody.setCollideWorldBounds(true);

    const activeWeapon = this.stats.getActiveWeapon();
    this.visual = new LayeredSprite(scene, x, y + 4, appearance, {
      showWeapon: true,
      weaponType: activeWeapon.type,
    });

    this.input = new PlayerInput(scene);
    this.controller = new PlayerController(this, this.input, {
      speed: this.stats.derived.moveSpeed,
    });

    this.syncEquipmentVisuals();
    this.stats.emitSnapshot();
  }

  get x() {
    return this.physicsAnchor.x;
  }

  get y() {
    return this.physicsAnchor.y;
  }

  getFootY() {
    return this.physicsAnchor.y + 4;
  }

  syncEquipmentVisuals() {
    this.stats.recalculateDerived({ preserveRatio: true });
    if (this.controller) {
      this.controller.speed = this.stats.derived.moveSpeed;
    }
    const weapon = this.stats.getActiveWeapon();
    if (this.visual && weapon) {
      this.visual.setWeaponType(weapon.type);
    }
    if (this.visual && this.equipmentSystem) {
      this.visual.setHeadgearVisual(this.equipmentSystem.getEquippedHeadVisualColor());
    }
  }

  syncWeaponVisual() {
    this.syncEquipmentVisuals();
  }

  syncVisual(direction, isMoving) {
    this.visual.setPosition(this.physicsAnchor.x, this.physicsAnchor.y + 4);
    this.visual.playState(direction, isMoving);
  }

  teleportAndRestore(x, y) {
    this.physicsAnchor.setPosition(x, y);
    if (this.physicsBody) {
      this.physicsBody.setVelocity(0, 0);
      this.physicsBody.reset(x, y);
    }
    this.controller.resetCombatStates();
    this.stats.restoreAll();
    this.syncVisual(this.controller.facing, false);
  }

  update(deltaMs, onStatusDamage = null) {
    this.stats.update(deltaMs, onStatusDamage);
    this.controller.speed = this.stats.derived.moveSpeed;
    this.controller.update(deltaMs);
  }

  destroy() {
    if (this.input) {
      this.input.destroy();
      this.input = null;
    }
    if (this.visual) {
      this.visual.destroy();
      this.visual = null;
    }
    if (this.physicsAnchor && this.physicsAnchor.scene) {
      this.physicsAnchor.destroy();
      this.physicsAnchor = null;
    }
    this.physicsBody = null;
  }
}
