/**
 * VirtualInputState (Mobile Touch & Analog Bridge):
 * Menyimpan state input sentuh secara terpusat agar PlayerInput di WorldScene,
 * DungeonScene, dan HomeScene otomatis merespons Virtual Analog & tombol aksi
 * tanpa duplikasi kode di tiap scene.
 */
class VirtualInputState {
  constructor() {
    this.touchEnabled = this._detectTouchDevice();
    this.moveX = 0;
    this.moveY = 0;
    this.attackHeld = false;
    this._dodgeQueued = false;
    this._interactQueued = false;
    this._swapQueued = false;
    this._skillQueue = -1;
    this.pointerConsumedByHud = false;
  }

  _detectTouchDevice() {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
    );
  }

  setTouchEnabled(enabled) {
    this.touchEnabled = Boolean(enabled);
    if (!this.touchEnabled) {
      this.resetTransient();
    }
  }

  toggleTouchEnabled() {
    this.setTouchEnabled(!this.touchEnabled);
    return this.touchEnabled;
  }

  setMoveVector(x, y) {
    const mag = Math.hypot(x, y);
    if (mag < 0.12) {
      this.moveX = 0;
      this.moveY = 0;
      return;
    }
    if (mag > 1) {
      this.moveX = x / mag;
      this.moveY = y / mag;
    } else {
      this.moveX = x;
      this.moveY = y;
    }
  }

  setAttackHeld(held) {
    this.attackHeld = Boolean(held);
  }

  queueDodge() {
    this._dodgeQueued = true;
  }

  queueInteract() {
    this._interactQueued = true;
  }

  queueSwapWeapon() {
    this._swapQueued = true;
  }

  queueSkill(slotIndex) {
    if (slotIndex >= 0 && slotIndex <= 2) {
      this._skillQueue = slotIndex;
    }
  }

  consumeDodge() {
    if (!this._dodgeQueued) return false;
    this._dodgeQueued = false;
    return true;
  }

  consumeInteract() {
    if (!this._interactQueued) return false;
    this._interactQueued = false;
    return true;
  }

  consumeSwapWeapon() {
    if (!this._swapQueued) return false;
    this._swapQueued = false;
    return true;
  }

  consumeSkillIndex() {
    const idx = this._skillQueue;
    this._skillQueue = -1;
    return idx;
  }

  resetTransient() {
    this.moveX = 0;
    this.moveY = 0;
    this.attackHeld = false;
    this._dodgeQueued = false;
    this._interactQueued = false;
    this._swapQueued = false;
    this._skillQueue = -1;
  }
}

export const virtualInput = new VirtualInputState();
export { VirtualInputState };
