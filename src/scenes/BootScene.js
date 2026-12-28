import Phaser from 'phaser';
import { SCENES } from '../config/constants.js';
import { gameState } from '../core/GameState.js';

/**
 * BootScene: inisialisasi state inti (settings, bahasa default ID, data simpanan)
 * sebelum masuk ke PreloadScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.BOOT });
  }

  create() {
    gameState.init();
    this.scene.start(SCENES.PRELOAD);
  }
}
