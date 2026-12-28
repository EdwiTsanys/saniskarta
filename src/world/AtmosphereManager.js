import { VIEWPORT, WEATHER_TYPES } from '../config/constants.js';

/**
 * AtmosphereManager (Tahap #3 Visual Polish):
 * Merender pencahayaan bertahap Day/Night, partikel hujan ringan/deras + percikan
 * rintik di tanah, kabut tipis Hutan Purba, serta kunang-kunang malam lembut
 * HANYA di dalam scene dunia (tidak pernah menggelapkan UIScene).
 */
export class AtmosphereManager {
  constructor(scene, atmosphereTheme = 'tropical_warm') {
    this.scene = scene;
    this.atmosphereTheme = atmosphereTheme;

    this.tintRect = scene.add
      .rectangle(VIEWPORT.WIDTH / 2, VIEWPORT.HEIGHT / 2, VIEWPORT.WIDTH * 2, VIEWPORT.HEIGHT * 2, 0x000000, 0)
      .setScrollFactor(0)
      .setDepth(970);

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

    // Percikan rintik air hujan di permukaan tanah
    this._splashes = [];
    for (let i = 0; i < 16; i += 1) {
      this._splashes.push({
        x: Math.random() * VIEWPORT.WIDTH,
        y: 60 + Math.random() * (VIEWPORT.HEIGHT - 120),
        age: Math.random() * 0.45,
        life: 0.32 + Math.random() * 0.22,
      });
    }

    // Kunang-kunang malam tambahan (tampil otomatis saat nightFactor > 0.3)
    this._nightFireflies = [];
    for (let i = 0; i < 18; i += 1) {
      this._nightFireflies.push({
        x: Math.random() * VIEWPORT.WIDTH,
        y: 40 + Math.random() * (VIEWPORT.HEIGHT - 80),
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 10,
        phase: Math.random() * Math.PI * 2,
        gold: i % 2 === 0,
      });
    }

    this._mistBands = [];
    if (atmosphereTheme === 'emerald_mystic' || atmosphereTheme === 'coastal_breeze') {
      for (let i = 0; i < 5; i += 1) {
        this._mistBands.push({
          x: i * 240,
          y: 120 + i * 76,
          w: 260,
          h: atmosphereTheme === 'coastal_breeze' ? 22 : 34,
          speed: (atmosphereTheme === 'coastal_breeze' ? 14 : 8) + (i % 3) * 4,
        });
      }
    }
  }

  update(deltaMs, snapshot) {
    if (!snapshot || !this.tintRect || !this.tintRect.scene) return;
    const dt = deltaMs / 1000;

    // 1. Pencahayaan bertahap
    const { color, alpha, nightFactor } = snapshot.lighting;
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

    // 3. Partikel hujan ringan/deras + percikan di tanah + kunang-kunang malam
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

      // Percikan rintik air hujan melingkar kecil di tanah
      const splashCount = isHeavy ? this._splashes.length : 7;
      for (let i = 0; i < splashCount; i += 1) {
        const sp = this._splashes[i];
        sp.age += dt;
        if (sp.age >= sp.life) {
          sp.age = 0;
          sp.x = 30 + Math.random() * (VIEWPORT.WIDTH - 60);
          sp.y = 50 + Math.random() * (VIEWPORT.HEIGHT - 100);
        }
        const p = sp.age / sp.life;
        const rad = 2 + p * 7;
        this.weatherGraphics.lineStyle(1, 0xd4f2fa, (1 - p) * (isHeavy ? 0.45 : 0.3));
        this.weatherGraphics.strokeEllipse(sp.x, sp.y, rad * 2, rad * 0.75);
      }
    }

    // 4. Kunang-kunang malam hangat (tidak muncul saat hujan deras)
    if (nightFactor > 0.3 && !isHeavy) {
      const nfScale = Math.min(1, (nightFactor - 0.3) / 0.5);
      for (const ff of this._nightFireflies) {
        ff.phase += dt * 2.2;
        ff.x += ff.vx * dt;
        ff.y += ff.vy * dt;
        if (ff.x < 10) ff.x = VIEWPORT.WIDTH - 10;
        if (ff.x > VIEWPORT.WIDTH - 10) ff.x = 10;
        if (ff.y < 30) ff.y = VIEWPORT.HEIGHT - 30;
        if (ff.y > VIEWPORT.HEIGHT - 30) ff.y = 30;

        const glow = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(ff.phase))) * nfScale;
        this.weatherGraphics.fillStyle(ff.gold ? 0xf4c96b : 0x4de1c1, glow * 0.35);
        this.weatherGraphics.fillCircle(ff.x, ff.y, 4);
        this.weatherGraphics.fillStyle(ff.gold ? 0xfff6cc : 0xe3fff8, glow * 0.85);
        this.weatherGraphics.fillRect(Math.round(ff.x) - 1, Math.round(ff.y) - 1, 2, 2);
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
    this._splashes = [];
    this._nightFireflies = [];
    this._mistBands = [];
  }
}
