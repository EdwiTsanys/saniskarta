import Phaser from 'phaser';
import { VIEWPORT } from '../../config/constants.js';
import { gameState } from '../../core/GameState.js';
import { virtualInput } from '../../core/VirtualInputState.js';

/**
 * Membaca seluruh input gerak, pertarungan, interaksi, dan Quick-Use Consumable (1-4).
 * Otomatis terkunci ketika modal apa pun (Settings, Character, Inventory, Craft) sedang terbuka.
 */
export class PlayerInput {
  constructor(scene) {
    this.scene = scene;
    this.cursors = scene.input.keyboard.createCursorKeys();
    this.keys = scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      attack: Phaser.Input.Keyboard.KeyCodes.J,
      dodgeSpace: Phaser.Input.Keyboard.KeyCodes.SPACE,
      dodgeShift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      swapWeapon: Phaser.Input.Keyboard.KeyCodes.TAB,
      skill0: Phaser.Input.Keyboard.KeyCodes.Q,
      skill1: Phaser.Input.Keyboard.KeyCodes.R,
      skill2: Phaser.Input.Keyboard.KeyCodes.F,
      interact: Phaser.Input.Keyboard.KeyCodes.E,
      quick0: Phaser.Input.Keyboard.KeyCodes.ONE,
      quick1: Phaser.Input.Keyboard.KeyCodes.TWO,
      quick2: Phaser.Input.Keyboard.KeyCodes.THREE,
      quick3: Phaser.Input.Keyboard.KeyCodes.FOUR,
    });

    scene.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.TAB,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    ]);

    this.locked = false;
    this._mouseAttackDown = false;

    this._onPointerDown = (pointer) => {
      if (this.isBlocked()) return;
      if (pointer.button !== 0 && !pointer.wasTouch) return;
      // Jangan memicu serangan dunia saat menyentuh area HUD (atas, kiri Mini-Map/Quest, bawah, atau kontrol sentuh)
      if (pointer.y < 92 || pointer.y > VIEWPORT.HEIGHT - 112) return;
      if (pointer.x < 220 && pointer.y < 185) return;
      if (virtualInput.touchEnabled && (pointer.x < 195 || pointer.x > VIEWPORT.WIDTH - 210)) return;
      if (virtualInput.pointerConsumedByHud) return;
      this._mouseAttackDown = true;
    };

    this._onPointerUp = () => {
      this._mouseAttackDown = false;
    };

    scene.input.on('pointerdown', this._onPointerDown);
    scene.input.on('pointerup', this._onPointerUp);
  }

  setLocked(locked) {
    this.locked = Boolean(locked);
    if (this.locked) {
      this._mouseAttackDown = false;
    }
  }

  isBlocked() {
    return this.locked || gameState.isAnyModalOpen();
  }

  getMovementVector() {
    if (this.isBlocked()) return { x: 0, y: 0 };

    let x = 0;
    let y = 0;
    if (this.cursors.left.isDown || this.keys.left.isDown) x -= 1;
    if (this.cursors.right.isDown || this.keys.right.isDown) x += 1;
    if (this.cursors.up.isDown || this.keys.up.isDown) y -= 1;
    if (this.cursors.down.isDown || this.keys.down.isDown) y += 1;

    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    if (x === 0 && y === 0 && (virtualInput.moveX !== 0 || virtualInput.moveY !== 0)) {
      return { x: virtualInput.moveX, y: virtualInput.moveY };
    }
    return { x, y };
  }

  isAttackHeld() {
    if (this.isBlocked()) return false;
    return this.keys.attack.isDown || this._mouseAttackDown || virtualInput.attackHeld;
  }

  isDodgeJustPressed() {
    if (this.isBlocked()) return false;
    return (
      Phaser.Input.Keyboard.JustDown(this.keys.dodgeSpace) ||
      Phaser.Input.Keyboard.JustDown(this.keys.dodgeShift) ||
      virtualInput.consumeDodge()
    );
  }

  isSwapWeaponJustPressed() {
    if (this.isBlocked()) return false;
    return Phaser.Input.Keyboard.JustDown(this.keys.swapWeapon) || virtualInput.consumeSwapWeapon();
  }

  isInteractJustPressed() {
    if (this.isBlocked()) return false;
    return Phaser.Input.Keyboard.JustDown(this.keys.interact) || virtualInput.consumeInteract();
  }

  getSkillJustPressedIndex() {
    if (this.isBlocked()) return -1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.skill0)) return 0;
    if (Phaser.Input.Keyboard.JustDown(this.keys.skill1)) return 1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.skill2)) return 2;
    return virtualInput.consumeSkillIndex();
  }

  getQuickSlotJustPressedIndex() {
    if (this.isBlocked()) return -1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.quick0)) return 0;
    if (Phaser.Input.Keyboard.JustDown(this.keys.quick1)) return 1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.quick2)) return 2;
    if (Phaser.Input.Keyboard.JustDown(this.keys.quick3)) return 3;
    return -1;
  }

  destroy() {
    if (this.scene?.input) {
      this.scene.input.off('pointerdown', this._onPointerDown);
      this.scene.input.off('pointerup', this._onPointerUp);
    }
  }
}
