import { PALETTE } from '../../config/constants.js';

/**
 * Komponen tombol bergaya pixel-art kayu & emas yang dapat digunakan ulang di seluruh UI.
 */
export class PixelButton {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} config
   * @param {number} config.x
   * @param {number} config.y
   * @param {number} [config.width=240]
   * @param {number} [config.height=38]
   * @param {string} config.label
   * @param {'primary'|'secondary'|'danger'} [config.variant='secondary']
   * @param {boolean} [config.disabled=false]
   * @param {() => void} [config.onClick]
   */
  constructor(scene, config) {
    this.scene = scene;
    this.width = config.width ?? 240;
    this.height = config.height ?? 38;
    this.variant = config.variant ?? 'secondary';
    this.disabled = Boolean(config.disabled);
    this.onClick = config.onClick ?? (() => {});
    this._hovered = false;

    this.container = scene.add.container(config.x, config.y);
    this.bg = scene.add.graphics();
    this.labelText = scene.add
      .text(0, 0, config.label || '', {
        fontFamily: 'Courier New, monospace',
        fontSize: config.fontSize || '15px',
        fontStyle: 'bold',
        color: '#f3ead3',
      })
      .setOrigin(0.5);

    this.hitArea = scene.add
      .rectangle(0, 0, this.width, this.height, 0x000000, 0)
      .setInteractive({ useHandCursor: !this.disabled });

    this.container.add([this.bg, this.labelText, this.hitArea]);

    this.hitArea.on('pointerover', () => {
      if (this.disabled) return;
      this._hovered = true;
      this._redraw();
    });
    this.hitArea.on('pointerout', () => {
      this._hovered = false;
      this._redraw();
    });
    this.hitArea.on('pointerdown', () => {
      if (this.disabled) return;
      this.onClick();
    });

    this._redraw();
  }

  setLabel(text) {
    this.labelText.setText(text);
    return this;
  }

  setVariant(variant) {
    this.variant = variant;
    this._redraw();
    return this;
  }

  setDisabled(disabled) {
    this.disabled = Boolean(disabled);
    if (this.disabled) {
      this._hovered = false;
      this.hitArea.disableInteractive();
    } else {
      this.hitArea.setInteractive({ useHandCursor: true });
    }
    this._redraw();
    return this;
  }

  setVisible(visible) {
    this.container.setVisible(visible);
    return this;
  }

  _redraw() {
    const hw = Math.floor(this.width / 2);
    const hh = Math.floor(this.height / 2);
    let fill = PALETTE.WOOD_MID;
    let border = PALETTE.WOOD_BORDER;
    let textColor = '#f3ead3';

    if (this.disabled) {
      fill = 0x1e2524;
      border = 0x4b5654;
      textColor = '#7d8a87';
    } else if (this.variant === 'primary') {
      fill = this._hovered ? 0x2b6e5f : 0x205448;
      border = this._hovered ? 0x76f3d8 : PALETTE.DAYA_CYAN;
      textColor = '#f6fffd';
    } else if (this.variant === 'danger') {
      fill = this._hovered ? 0x8f2c2c : 0x6b2222;
      border = this._hovered ? 0xf28b8b : PALETTE.DANGER_RED;
      textColor = '#ffecec';
    } else {
      fill = this._hovered ? 0x5c3c2a : PALETTE.WOOD_MID;
      border = this._hovered ? PALETTE.TROPICAL_SUN : PALETTE.WOOD_BORDER;
    }

    this.bg.clear();
    // Bayangan luar gelap
    this.bg.fillStyle(0x091110, 0.9);
    this.bg.fillRect(-hw + 2, -hh + 2, this.width, this.height);
    // Badan tombol
    this.bg.fillStyle(fill, 1);
    this.bg.fillRect(-hw, -hh, this.width, this.height);
    // Garis tepi pixel
    this.bg.lineStyle(2, border, 1);
    this.bg.strokeRect(-hw + 1, -hh + 1, this.width - 2, this.height - 2);
    // Highlight atas halus
    if (!this.disabled) {
      this.bg.fillStyle(0xffffff, 0.08);
      this.bg.fillRect(-hw + 3, -hh + 3, this.width - 6, 3);
    }

    this.labelText.setColor(textColor);
  }

  destroy() {
    if (this.container && this.container.scene) {
      this.container.destroy(true);
    }
  }
}
