import Phaser from 'phaser';
import { SCENES } from '../config/constants.js';
import { audioManager } from '../core/AudioManager.js';
import { gameState } from '../core/GameState.js';

/**
 * BootScene: inisialisasi state inti (settings, bahasa default ID, data simpanan, audio SFX)
 * sebelum masuk ke PreloadScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.BOOT });
  }

  create() {
    gameState.init();
    audioManager.init();
    this.scene.start(SCENES.PRELOAD);
  }
}
