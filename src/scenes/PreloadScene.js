import Phaser from 'phaser';
import { PALETTE, SCENES, VIEWPORT } from '../config/constants.js';
import { generateCorePixelTextures, queueManifestAssets } from '../core/AssetLoader.js';
import { i18n } from '../core/LocalizationManager.js';

/**
 * PreloadScene: memuat manifest asset secara terstruktur dan menghasilkan tekstur
 * pixel-art inti sebelum menampilkan TitleScene dan UIScene.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.PRELOAD });
  }

  preload() {
    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const barW = 360;
    const barH = 18;

    this.add
      .text(cx, cy - 36, i18n.t('loading.title'), {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    const frame = this.add.graphics();
    frame.lineStyle(2, PALETTE.WOOD_BORDER, 1);
    frame.strokeRect(cx - barW / 2, cy - barH / 2, barW, barH);

    const fill = this.add.graphics();
    const statusText = this.add
      .text(cx, cy + 28, i18n.t('loading.assets'), {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: '#c9be9f',
      })
      .setOrigin(0.5);

    this.load.on('progress', (value) => {
      fill.clear();
      fill.fillStyle(PALETTE.DAYA_CYAN, 1);
      fill.fillRect(cx - barW / 2 + 3, cy - barH / 2 + 3, Math.floor((barW - 6) * value), barH - 6);
    });

    this.load.on('complete', () => {
      fill.clear();
      fill.fillStyle(PALETTE.DAYA_CYAN, 1);
      fill.fillRect(cx - barW / 2 + 3, cy - barH / 2 + 3, barW - 6, barH - 6);
      statusText.setText(i18n.t('loading.systems'));
    });

    queueManifestAssets(this);
  }

  create() {
    generateCorePixelTextures(this);

    if (!this.scene.isActive(SCENES.UI)) {
      this.scene.launch(SCENES.UI);
    }
    this.scene.start(SCENES.TITLE);
  }
}
