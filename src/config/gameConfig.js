import Phaser from 'phaser';
import { PALETTE, VIEWPORT } from './constants.js';

/**
 * Membuat konfigurasi Phaser 3 pixel-perfect untuk SANISKARA.
 * @param {Array<typeof Phaser.Scene>} scenes
 * @returns {Phaser.Types.Core.GameConfig}
 */
export function createGameConfig(scenes) {
  return {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: VIEWPORT.WIDTH,
    height: VIEWPORT.HEIGHT,
    backgroundColor: PALETTE.BG_NIGHT,
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    input: {
      activePointers: 3,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: VIEWPORT.WIDTH,
      height: VIEWPORT.HEIGHT,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: scenes,
  };
}
