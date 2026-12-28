import { VIEWPORT } from '../config/constants.js';

/**
 * CameraManager: kamera mengikuti pemain secara halus, terkunci pada batas map,
 * dengan roundPixels agar pixel art tidak blur maupun jitter.
 */
export class CameraManager {
  /**
   * @param {Phaser.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.camera = scene.cameras.main;
  }

  setup(worldWidth, worldHeight, target, zoom = VIEWPORT.WORLD_ZOOM) {
    this.camera.setZoom(zoom);
    this.camera.setRoundPixels(true);
    this.camera.setBounds(0, 0, worldWidth, worldHeight);

    if (target) {
      this.camera.startFollow(target, true, 0.12, 0.12);
    }
    return this;
  }

  fadeIn(duration = 320) {
    this.camera.fadeIn(duration, 10, 18, 17);
  }

  fadeOut(duration = 280, onComplete = null) {
    this.camera.fadeOut(duration, 10, 18, 17);
    if (onComplete) {
      this.camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, onComplete);
    }
  }
}
