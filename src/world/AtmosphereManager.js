import { VIEWPORT, WEATHER_TYPES } from '../config/constants.js';

/**
 * AtmosphereManager (Fase 5):
 * Merender pencahayaan bertahap Day/Night, partikel hujan ringan/deras, serta kabut tipis
 * Hutan Purba HANYA di dalam WorldScene (tidak pernah menggelapkan UIScene).
 */
export class AtmosphereManager {
  /**
   * @param {Phaser.Scene} scene
   * @param {string} atmosphereTheme
   */
  constructor(scene, atmosphereTheme = 'tropical_warm') {
    this.scene = scene;
    this.atmosphereTheme = atmosphereTheme;

    // Overlay pencahayaan full-screen pada kamera dunia (scrollFactor 0)
    // Karena kamera dunia di-zoom (2.5x), gunakan ukuran besar yang pasti menutupi seluruh viewport
    this.tintRect = scene.add
      .rectangle(VIEWPORT.WIDTH / 2, VIEWPORT.HEIGHT / 2, VIEWPORT.WIDTH * 2, VIEWPORT.HEIGHT * 2, 0x000000, 0)
      .setScrollFactor(0)
      .setDepth(970);

    // Layer grafis hujan & kabut (scrollFactor 0 agar ringan dan stabil di semua ukuran map)
    this.weatherGraphics = scene.add.graphics().setScrollFactor(0).setDepth(975);
    this.mistGraphics = scene.add.graphics().setScrollFactor(0).setDepth(965);

    this._rainDrops = [];
    for (let i = 0; i < 65; i += 1) {
      this._rainDrops.push({
        x: Math.random() * VIEWPORT.WIDTH,
        y: Math.random() * VIEWPORT.HEIGHT,
        speed: 220 + Math.random() * 140,
        len: 7 + Math.random() * 6,
      });
    }

    // Riak percikan tetesan hujan di tanah
    this._splashes = [];
    for (let i = 0; i < 20; i += 1) {
      this._splashes.push({
        x: Math.random() * VIEWPORT.WIDTH,
        y: 60 + Math.random() * (VIEWPORT.HEIGHT - 120),
        age: Math.random(),
        speed: 1.8 + Math.random() * 1.2,
      });
    }

    this._mistBands = [];
    if (atmosphereTheme === 'emerald_mystic') {
      for (let i = 0; i < 5; i += 1) {
        this._mistBands.push({
          x: i * 240,
          y: 120 + i * 76,
          w: 260,
          h: 34,
          speed: 8 + (i % 3) * 4,
        });
      }
    }
  }

  update(deltaMs, snapshot) {
    if (!snapshot || !this.tintRect || !this.tintRect.scene) return;
    const dt = deltaMs / 1000;

    // 1. Terapkan warna pencahayaan bertahap
    const { color, alpha } = snapshot.lighting;
    this.tintRect.setFillStyle(color, alpha);

    // 2. Kabut tipis Hutan Purba
    this.mistGraphics.clear();
    if (this._mistBands.length > 0) {
      const mistAlpha = snapshot.weather === WEATHER_TYPES.CLEAR ? 0.05 : 0.09;
      this.mistGraphics.fillStyle(0xbfe8de, mistAlpha);
      for (const band of this._mistBands) {
        band.x += band.speed * dt;
        if (band.x > VIEWPORT.WIDTH + 80) band.x = -band.w - 40;
        this.mistGraphics.fillEllipse(band.x, band.y, band.w, band.h);
      }
    }

    // 3. Partikel hujan ringan / deras
    this.weatherGraphics.clear();
    const isLight = snapshot.weather === WEATHER_TYPES.LIGHT_RAIN;
    const isHeavy = snapshot.weather === WEATHER_TYPES.HEAVY_RAIN;

    if (isLight || isHeavy) {
      const activeCount = isHeavy ? this._rainDrops.length : 28;
      const lineAlpha = isHeavy ? 0.48 : 0.32;
      const speedMult = isHeavy ? 1.35 : 0.9;
      this.weatherGraphics.lineStyle(1, 0xbde8f5, lineAlpha);

      for (let i = 0; i < activeCount; i += 1) {
        const drop = this._rainDrops[i];
        drop.x -= drop.speed * 0.25 * speedMult * dt;
        drop.y += drop.speed * speedMult * dt;

        if (drop.y > VIEWPORT.HEIGHT + 16) {
          drop.y = -12;
          drop.x = Math.random() * (VIEWPORT.WIDTH + 120);
        }
        if (drop.x < -20) {
          drop.x = VIEWPORT.WIDTH + 20;
        }

        this.weatherGraphics.lineBetween(
          drop.x,
          drop.y,
          drop.x - drop.len * 0.28,
          drop.y + drop.len,
        );
      }

      // Percikan rintik hujan memantul di tanah
      const splashCount = isHeavy ? this._splashes.length : 10;
      for (let i = 0; i < splashCount; i += 1) {
        const sp = this._splashes[i];
        sp.age += dt * sp.speed;
        if (sp.age >= 1) {
          sp.age = 0;
          sp.x = Math.random() * VIEWPORT.WIDTH;
          sp.y = 60 + Math.random() * (VIEWPORT.HEIGHT - 120);
        }
        const r = 1.5 + sp.age * 5.5;
        const a = (1 - sp.age) * (isHeavy ? 0.45 : 0.3);
        this.weatherGraphics.lineStyle(1, 0xd8f3ff, a);
        this.weatherGraphics.strokeEllipse(sp.x, sp.y, r * 2, r * 0.85);
      }
    }
  }

  destroy() {
    if (this.tintRect && this.tintRect.scene) this.tintRect.destroy();
    if (this.weatherGraphics && this.weatherGraphics.scene) this.weatherGraphics.destroy();
    if (this.mistGraphics && this.mistGraphics.scene) this.mistGraphics.destroy();
    this.tintRect = null;
    this.weatherGraphics = null;
    this.mistGraphics = null;
    this._rainDrops = [];
    this._mistBands = [];
  }
}
