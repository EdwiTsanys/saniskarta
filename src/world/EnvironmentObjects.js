import { EVENTS } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { i18n } from '../core/LocalizationManager.js';

/**
 * Spesifikasi tapak collision & anchor untuk setiap jenis objek lingkungan.
 * Koordinat collision relatif terhadap titik kaki (origin 0.5, 1.0).
 */
const OBJECT_SPECS = {
  px_house_player: {
    colliders: [{ ox: 0, oy: -16, w: 62, h: 26 }],
    labelOffsetY: -74,
  },
  px_house_villager: {
    colliders: [{ ox: 0, oy: -14, w: 52, h: 24 }],
    labelOffsetY: -66,
  },
  px_pendopo: {
    // Tiang-tiang pendopo tetap solid, tetapi ruang sekitarnya terbuka luas
    colliders: [
      { ox: -25, oy: -12, w: 10, h: 12 },
      { ox: 25, oy: -12, w: 10, h: 12 },
    ],
    labelOffsetY: -70,
  },
  px_prasasti: {
    colliders: [{ ox: 0, oy: -7, w: 20, h: 12 }],
    labelOffsetY: -48,
  },
  px_gate_forest: {
    // Dua tiang kiri-kanan solid; tengah gerbang memiliki gapura yang bisa didekati
    colliders: [
      { ox: -22, oy: -8, w: 12, h: 12 },
      { ox: 22, oy: -8, w: 12, h: 12 },
    ],
    labelOffsetY: -58,
  },
  px_tree_tropical: {
    colliders: [{ ox: 0, oy: -6, w: 12, h: 10 }],
    sway: 0.026,
  },
  px_bamboo_cluster: {
    colliders: [{ ox: 0, oy: -5, w: 16, h: 8 }],
    sway: 0.042,
  },
  px_rock_moss: {
    colliders: [{ ox: 0, oy: -6, w: 16, h: 10 }],
  },
  px_lantern_post: {
    colliders: [{ ox: 0, oy: -4, w: 6, h: 6 }],
    warmGlow: true,
  },
  px_tree_ancient: {
    colliders: [{ ox: 0, oy: -8, w: 16, h: 12 }],
    sway: 0.02,
  },
  px_ruin_pillar: {
    colliders: [{ ox: 0, oy: -6, w: 14, h: 10 }],
  },
  px_dungeon_gate: {
    colliders: [{ ox: 0, oy: -12, w: 56, h: 20 }],
    labelOffsetY: -64,
  },
};

/**
 * EnvironmentObjects: menempatkan bangunan, pohon, bambu, lentera, dan Batu Prasasti
 * dari data objek Tiled ke dunia game lengkap dengan collision, depth sort, dan atmosfer lembut.
 */
export class EnvironmentObjects {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./CollisionManager.js').CollisionManager} collisionManager
   * @param {import('./DepthSortManager.js').DepthSortManager} depthSortManager
   */
  constructor(scene, collisionManager, depthSortManager) {
    this.scene = scene;
    this.collisionManager = collisionManager;
    this.depthSortManager = depthSortManager;

    this._sprites = [];
    this._labels = [];
    this._ambientMotes = [];
    this._swayItems = [];
    this._lanternGlows = [];
    this._leaves = [];
    this._waterGlints = [];
    this._unsubLang = eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this._refreshLabels());
  }

  populate(objectRecords, waterLayer = null) {
    for (const rec of objectRecords) {
      const textureKey = rec.props?.texture;
      if (!textureKey || !this.scene.textures.exists(textureKey)) continue;

      const sprite = this.scene.add.image(rec.x, rec.y, textureKey).setOrigin(0.5, 1);
      this._sprites.push(sprite);

      this.depthSortManager.register({
        getFootY: () => sprite.y,
        setDepth: (d) => sprite.setDepth(d),
      });

      const spec = OBJECT_SPECS[textureKey];
      if (spec?.sway) {
        this._swayItems.push({
          sprite,
          amp: spec.sway,
          phase: (rec.x * 0.03 + rec.y * 0.02) % (Math.PI * 2),
        });
      }
      if (spec?.colliders) {
        for (const box of spec.colliders) {
          this.collisionManager.addStaticBox(rec.x + box.ox, rec.y + box.oy, box.w, box.h);
        }
      }

      if (spec?.warmGlow) {
        const glow = this.scene.add
          .circle(rec.x, rec.y - 21, 16, 0xf4c96b, 0.16)
          .setDepth(5);
        this._sprites.push(glow);
        this._lanternGlows.push({ glow, phase: rec.x * 0.1 });
      }

      if (rec.props?.glow) {
        const aura = this.scene.add
          .circle(rec.x, rec.y - 22, 22, 0x4de1c1, 0.16)
          .setDepth(5);
        this.scene.tweens.add({
          targets: aura,
          alpha: 0.32,
          scale: 1.12,
          duration: 1800,
          ease: 'Sine.easeInOut',
          yoyo: true,
          repeat: -1,
        });
        this._sprites.push(aura);
      }

      if (rec.props?.labelKey) {
        const label = this.scene.add
          .text(rec.x, rec.y + (spec?.labelOffsetY ?? -44), i18n.t(rec.props.labelKey), {
            fontFamily: 'Courier New, monospace',
            fontSize: '8px',
            fontStyle: 'bold',
            color: '#f3ead3',
            backgroundColor: 'rgba(16, 29, 28, 0.72)',
            padding: { x: 4, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(900);
        this._labels.push({ textObj: label, key: rec.props.labelKey });
      }
    }

    this._spawnAmbientFireflies();
    this._spawnDriftingLeaves();
    if (waterLayer) {
      this._spawnWaterGlints(waterLayer);
    }
  }

  _spawnDriftingLeaves() {
    const colors = [0x67d156, 0x8fd14f, 0xf4c96b, 0x4ca657];
    for (let i = 0; i < 10; i += 1) {
      const x = 60 + ((i * 79) % 560);
      const y = 40 + ((i * 53) % 420);
      const leaf = this.scene.add
        .rectangle(x, y, 3, 2, colors[i % colors.length], 0.72)
        .setDepth(840);
      this._leaves.push({
        sprite: leaf,
        originX: x,
        originY: y,
        phase: i * 1.1,
        speedX: 9 + (i % 4) * 3,
        speedY: 4 + (i % 3) * 2,
      });
    }
  }

  _spawnWaterGlints(waterLayer) {
    const tiles = [];
    waterLayer.forEachTile((tile) => {
      if (tile.index > 0) tiles.push(tile);
    });
    if (tiles.length === 0) return;

    const count = Math.min(18, Math.max(6, Math.floor(tiles.length / 8)));
    for (let i = 0; i < count; i += 1) {
      const t = tiles[Math.floor((i * tiles.length) / count)];
      const wx = t.pixelX + 8;
      const wy = t.pixelY + 8;
      const glint = this.scene.add
        .rectangle(wx, wy, 5, 1, 0xd8fff6, 0.55)
        .setDepth(4);
      this._waterGlints.push({
        sprite: glint,
        baseX: wx,
        baseY: wy,
        phase: i * 0.85,
      });
    }
  }

  _spawnAmbientFireflies() {
    // Partikel lembut di sekitar Batu Prasasti, tepi sungai, dan gerbang hutan
    const zones = [
      { x: 440, y: 200 },
      { x: 605, y: 280 },
      { x: 360, y: 65 },
      { x: 185, y: 365 },
    ];

    for (let i = 0; i < 14; i += 1) {
      const base = zones[i % zones.length];
      const texKey = i % 2 === 0 ? 'px_mote_daya' : 'px_mote_gold';
      const x = base.x + ((i * 29) % 70) - 35;
      const y = base.y + ((i * 19) % 50) - 25;
      const sprite = this.scene.add.image(x, y, texKey).setDepth(850).setAlpha(0.5);
      this._ambientMotes.push({
        sprite,
        originX: x,
        originY: y,
        phase: i * 0.9,
      });
    }
  }

  update(_time, delta) {
    const dt = delta / 1000;
    for (const mote of this._ambientMotes) {
      if (!mote.sprite || !mote.sprite.scene) continue;
      mote.phase += dt * 1.6;
      mote.sprite.x = Math.round(mote.originX + Math.sin(mote.phase) * 8);
      mote.sprite.y = Math.round(mote.originY + Math.cos(mote.phase * 0.8) * 6);
      mote.sprite.alpha = 0.25 + (Math.sin(mote.phase * 1.4) + 1) * 0.32;
    }

    // Goyangan angin lembut untuk pohon & rumpun bambu
    for (const item of this._swayItems) {
      if (!item.sprite || !item.sprite.scene) continue;
      item.phase += dt * 1.9;
      item.sprite.rotation = Math.sin(item.phase) * item.amp;
    }

    // Cahaya lentera berkedip hangat
    for (const lg of this._lanternGlows) {
      if (!lg.glow || !lg.glow.scene) continue;
      lg.phase += dt * 3.2;
      lg.glow.alpha = 0.14 + (Math.sin(lg.phase) + 1) * 0.05;
    }

    // Kelopak & daun tropis melayang terbawa angin
    for (const lf of this._leaves) {
      if (!lf.sprite || !lf.sprite.scene) continue;
      lf.phase += dt * 1.4;
      lf.sprite.x += lf.speedX * dt;
      lf.sprite.y += (lf.speedY + Math.sin(lf.phase) * 4) * dt;
      lf.sprite.rotation = Math.sin(lf.phase * 1.5) * 0.5;
      if (lf.sprite.x > lf.originX + 110 || lf.sprite.y > lf.originY + 85) {
        lf.sprite.x = lf.originX - 20;
        lf.sprite.y = lf.originY - 15;
      }
    }

    // Kilau arus air sungai mengalir lembut
    for (const wg of this._waterGlints) {
      if (!wg.sprite || !wg.sprite.scene) continue;
      wg.phase += dt * 2.6;
      wg.sprite.x = wg.baseX + Math.sin(wg.phase) * 3;
      wg.sprite.alpha = 0.18 + (Math.sin(wg.phase * 1.3) + 1) * 0.32;
    }
  }

  _refreshLabels() {
    for (const item of this._labels) {
      if (item.textObj && item.textObj.scene) {
        item.textObj.setText(i18n.t(item.key));
      }
    }
  }

  destroy() {
    if (this._unsubLang) {
      this._unsubLang();
      this._unsubLang = null;
    }
    for (const s of this._sprites) {
      if (s && s.scene) s.destroy();
    }
    for (const l of this._labels) {
      if (l.textObj && l.textObj.scene) l.textObj.destroy();
    }
    for (const m of this._ambientMotes) {
      if (m.sprite && m.sprite.scene) m.sprite.destroy();
    }
    for (const lf of this._leaves) {
      if (lf.sprite && lf.sprite.scene) lf.sprite.destroy();
    }
    for (const wg of this._waterGlints) {
      if (wg.sprite && wg.sprite.scene) wg.sprite.destroy();
    }
    this._sprites = [];
    this._labels = [];
    this._ambientMotes = [];
    this._swayItems = [];
    this._lanternGlows = [];
    this._leaves = [];
    this._waterGlints = [];
  }
}
