import Phaser from 'phaser';
import { EVENTS, PALETTE, SCENES, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { virtualInput } from '../../core/VirtualInputState.js';

/**
 * TouchControlsHUD (Mobile & Tablet Friendly, Multi-Touch):
 * - Kiri Bawah: Virtual Analog Joystick (360° ternormalisasi, meniru WASD)
 * - Kanan Bawah: Tombol Serang Besar [J] (tap/tahan untuk Charged), Dodge [SPC],
 *   Interaksi [E], dan Ganti Senjata [TAB], masing-masing berikon + badge hotkey.
 * Otomatis aktif di perangkat sentuh dan dapat di-toggle dari ikon [HP] di kanan atas.
 */
export class TouchControlsHUD {
  constructor(scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(130).setVisible(false);

    this._analogPointerId = null;
    this._attackPointerId = null;

    this.analogCenter = { x: 92, y: VIEWPORT.HEIGHT - 92 };
    this.analogRadius = 50;
    this.knobRadius = 20;

    this._buildAnalog();
    this._buildActionButtons();
    this._bindGlobalPointerRelease();

    this._unsubs = [
      eventBus.on(EVENTS.SCENE_CHANGED, () => this.refreshVisibility()),
      eventBus.on(EVENTS.MODAL_CHANGED, () => this.refreshVisibility()),
      eventBus.on(EVENTS.SAVE_UPDATED, () => this.refreshVisibility()),
    ];

    this.refreshVisibility();
  }

  _buildAnalog() {
    const { x, y } = this.analogCenter;
    const r = this.analogRadius;

    this.analogBase = this.scene.add.graphics();
    this.analogBase.fillStyle(0x0b1615, 0.56);
    this.analogBase.fillCircle(x, y, r);
    this.analogBase.lineStyle(2, PALETTE.WOOD_BORDER, 0.78);
    this.analogBase.strokeCircle(x, y, r);
    this.analogBase.lineStyle(1, PALETTE.DAYA_CYAN, 0.35);
    this.analogBase.strokeCircle(x, y, r - 14);

    // Label tipis W A S D sebagai penunjuk arah
    const labelStyle = {
      fontFamily: 'Courier New, monospace',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#9db3ae',
    };
    const lblW = this.scene.add.text(x, y - r + 9, 'W', labelStyle).setOrigin(0.5).setAlpha(0.75);
    const lblS = this.scene.add.text(x, y + r - 9, 'S', labelStyle).setOrigin(0.5).setAlpha(0.75);
    const lblA = this.scene.add.text(x - r + 9, y, 'A', labelStyle).setOrigin(0.5).setAlpha(0.75);
    const lblD = this.scene.add.text(x + r - 9, y, 'D', labelStyle).setOrigin(0.5).setAlpha(0.75);

    this.analogKnob = this.scene.add.circle(x, y, this.knobRadius, PALETTE.WOOD_MID, 0.9);
    this.analogKnob.setStrokeStyle(2, PALETTE.DAYA_CYAN, 0.95);

    // Zona sentuh ekstra lega untuk ibu jari kiri
    this.analogZone = this.scene.add
      .circle(x, y, r + 26, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    this.analogZone.on('pointerdown', (pointer) => {
      if (this._analogPointerId !== null) return;
      this._analogPointerId = pointer.id;
      this._updateAnalogFromPointer(pointer);
    });

    this.root.add([this.analogBase, lblW, lblS, lblA, lblD, this.analogKnob, this.analogZone]);
  }

  _createRoundActionBtn({ x, y, radius, fillColor, borderColor, badge, drawIcon, onDown, onUp }) {
    const bg = this.scene.add.graphics();
    const redraw = (pressed) => {
      bg.clear();
      bg.fillStyle(pressed ? 0x224a40 : fillColor, pressed ? 0.95 : 0.78);
      bg.fillCircle(x, y, radius);
      bg.lineStyle(pressed ? 3 : 2, borderColor, 0.95);
      bg.strokeCircle(x, y, radius);
    };
    redraw(false);

    const iconG = this.scene.add.graphics();
    drawIcon(iconG, x, y);

    // Badge hotkey di pojok atas kanan tombol
    const badgeBg = this.scene.add.graphics();
    const bw = Math.max(18, badge.length * 6 + 6);
    badgeBg.fillStyle(0x0b1514, 0.94);
    badgeBg.fillRect(x + radius - bw + 2, y - radius - 2, bw, 13);
    badgeBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.9);
    badgeBg.strokeRect(x + radius - bw + 2, y - radius - 2, bw, 13);

    const badgeText = this.scene.add
      .text(x + radius - bw / 2 + 2, y - radius + 4, badge, {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    const hit = this.scene.add
      .circle(x, y, radius + 4, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    hit.on('pointerdown', (pointer) => {
      redraw(true);
      onDown?.(pointer);
    });
    hit.on('pointerup', (pointer) => {
      redraw(false);
      onUp?.(pointer);
    });
    hit.on('pointerout', (pointer) => {
      redraw(false);
      onUp?.(pointer);
    });

    this.root.add([bg, iconG, badgeBg, badgeText, hit]);
    return { bg, iconG, hit, redraw };
  }

  _buildActionButtons() {
    // 1. Tombol Serang Besar (kanan bawah — tap/tahan Charged Attack)
    this.btnAttack = this._createRoundActionBtn({
      x: VIEWPORT.WIDTH - 66,
      y: VIEWPORT.HEIGHT - 70,
      radius: 34,
      fillColor: 0x3b1f1a,
      borderColor: PALETTE.TROPICAL_SUN,
      badge: 'J',
      drawIcon: (g, cx, cy) => {
        // Ikon pedang menyilang pixel-art
        g.fillStyle(0xf3ead3, 1);
        g.fillRect(cx - 2, cy - 14, 4, 18);
        g.fillStyle(0xf4c96b, 1);
        g.fillRect(cx - 8, cy + 4, 16, 3);
        g.fillStyle(0x96653d, 1);
        g.fillRect(cx - 2, cy + 7, 4, 7);
      },
      onDown: (pointer) => {
        this._attackPointerId = pointer.id;
        virtualInput.setAttackHeld(true);
      },
      onUp: (pointer) => {
        if (this._attackPointerId === null || this._attackPointerId === pointer.id) {
          this._attackPointerId = null;
          virtualInput.setAttackHeld(false);
        }
      },
    });

    // 2. Tombol Dodge (kiri bawah tombol Serang)
    this.btnDodge = this._createRoundActionBtn({
      x: VIEWPORT.WIDTH - 142,
      y: VIEWPORT.HEIGHT - 46,
      radius: 23,
      fillColor: 0x162e2a,
      borderColor: PALETTE.STAMINA_GREEN,
      badge: 'SPC',
      drawIcon: (g, cx, cy) => {
        // Garis kecepatan dash
        g.fillStyle(0x8fd14f, 1);
        g.fillRect(cx - 9, cy - 5, 12, 2);
        g.fillRect(cx - 6, cy, 14, 2);
        g.fillRect(cx - 9, cy + 5, 12, 2);
        g.fillRect(cx + 5, cy - 3, 4, 8);
      },
      onDown: () => virtualInput.queueDodge(),
    });

    // 3. Tombol Interaksi [E] (kiri atas tombol Serang)
    this.btnInteract = this._createRoundActionBtn({
      x: VIEWPORT.WIDTH - 144,
      y: VIEWPORT.HEIGHT - 118,
      radius: 23,
      fillColor: 0x1b332f,
      borderColor: PALETTE.DAYA_CYAN,
      badge: 'E',
      drawIcon: (g, cx, cy) => {
        // Ikon kilau interaksi
        g.fillStyle(0x4de1c1, 1);
        g.fillRect(cx - 2, cy - 9, 4, 18);
        g.fillRect(cx - 9, cy - 2, 18, 4);
        g.fillStyle(0xf3ead3, 1);
        g.fillRect(cx - 2, cy - 2, 4, 4);
      },
      onDown: () => virtualInput.queueInteract(),
    });

    // 4. Tombol Tukar Senjata [TAB] (di atas tombol Serang)
    this.btnSwap = this._createRoundActionBtn({
      x: VIEWPORT.WIDTH - 66,
      y: VIEWPORT.HEIGHT - 146,
      radius: 20,
      fillColor: 0x261d17,
      borderColor: PALETTE.WOOD_BORDER,
      badge: 'TAB',
      drawIcon: (g, cx, cy) => {
        // Panah tukar dua arah
        g.fillStyle(0xf4c96b, 1);
        g.fillRect(cx - 7, cy - 4, 12, 2);
        g.fillRect(cx + 3, cy - 6, 3, 6);
        g.fillStyle(0x4de1c1, 1);
        g.fillRect(cx - 5, cy + 3, 12, 2);
        g.fillRect(cx - 6, cy + 1, 3, 6);
      },
      onDown: () => virtualInput.queueSwapWeapon(),
    });
  }

  _bindGlobalPointerRelease() {
    this._onPointerMove = (pointer) => {
      if (this._analogPointerId !== null && pointer.id === this._analogPointerId) {
        this._updateAnalogFromPointer(pointer);
      }
    };
    this._onPointerUp = (pointer) => {
      if (this._analogPointerId !== null && pointer.id === this._analogPointerId) {
        this._resetAnalog();
      }
      if (this._attackPointerId !== null && pointer.id === this._attackPointerId) {
        this._attackPointerId = null;
        virtualInput.setAttackHeld(false);
        this.btnAttack?.redraw(false);
      }
    };

    this.scene.input.on('pointermove', this._onPointerMove);
    this.scene.input.on('pointerup', this._onPointerUp);
  }

  _updateAnalogFromPointer(pointer) {
    const { x, y } = this.analogCenter;
    const dx = pointer.x - x;
    const dy = pointer.y - y;
    const dist = Math.hypot(dx, dy);
    const maxDist = this.analogRadius - 8;

    const clampedDist = Math.min(dist, maxDist);
    const angle = Math.atan2(dy, dx);
    const kx = x + Math.cos(angle) * clampedDist;
    const ky = y + Math.sin(angle) * clampedDist;
    this.analogKnob.setPosition(kx, ky);

    const norm = maxDist > 0 ? clampedDist / maxDist : 0;
    virtualInput.setMoveVector(Math.cos(angle) * norm, Math.sin(angle) * norm);
  }

  _resetAnalog() {
    this._analogPointerId = null;
    this.analogKnob.setPosition(this.analogCenter.x, this.analogCenter.y);
    virtualInput.setMoveVector(0, 0);
  }

  refreshVisibility() {
    const inPlay =
      gameState.activeSceneKey === SCENES.WORLD ||
      gameState.activeSceneKey === SCENES.DUNGEON ||
      gameState.activeSceneKey === SCENES.HOME;
    const show =
      inPlay &&
      Boolean(gameState.saveData) &&
      !gameState.isAnyModalOpen() &&
      virtualInput.touchEnabled;

    this.root.setVisible(show);
    if (!show) {
      this._resetAnalog();
      this._attackPointerId = null;
      virtualInput.setAttackHeld(false);
    }
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.scene?.input) {
      this.scene.input.off('pointermove', this._onPointerMove);
      this.scene.input.off('pointerup', this._onPointerUp);
    }
    virtualInput.resetTransient();
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
