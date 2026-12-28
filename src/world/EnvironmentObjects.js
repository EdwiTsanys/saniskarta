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
    colliders: [
      { ox: -22, oy: -8, w: 12, h: 12 },
      { ox: 22, oy: -8, w: 12, h: 12 },
    ],
    labelOffsetY: -58,
  },
  px_tree_tropical: {
    colliders: [{ ox: 0, oy: -6, w: 12, h: 10 }],
    sway: 0.024,
  },
  px_bamboo_cluster: {
    colliders: [{ ox: 0, oy: -5, w: 16, h: 8 }],
    sway: 0.036,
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
    sway: 0.018,
  },
  px_ruin_pillar: {
    colliders: [{ ox: 0, oy: -6, w: 14, h: 10 }],
  },
  px_dungeon_gate: {
    colliders: [{ ox: 0, oy: -12, w: 56, h: 20 }],
    labelOffsetY: -64,
  },
  px_palm_tree: {
    colliders: [{ ox: 0, oy: -6, w: 10, h: 8 }],
    sway: 0.032,
  },
  px_watu_layar: {
    colliders: [{ ox: 0, oy: -12, w: 36, h: 16 }],
    labelOffsetY: -62,
  },
  px_fishing_boat: {
    colliders: [{ ox: 0, oy: -8, w: 34, h: 12 }],
    labelOffsetY: -30,
  },
  px_coral_rock: {
    colliders: [{ ox: 0, oy: -5, w: 14, h: 9 }],
  },
};

/**
 * EnvironmentObjects (Tahap #3 Visual Polish):
 * Menempatkan bangunan, pohon, bambu, lentera, dan Batu Prasasti dengan collision,
 * depth sort, animasi pohon/bambu bergoyang, lentera berkedip hangat, kilau arus sungai,
 * serta kunang-kunang & daun melayang ringan.
 */
export class EnvironmentObjects {
  constructor(scene, collisionManager, depthSortManager) {
    this.scene = scene;
    this.collisionManager = collisionManager;
    this.depthSortManager = depthSortManager;

    this._sprites = [];
    this._labels = [];
    this._ambientMotes = [];
    this._swayTargets = [];
    this._lanternGlows = [];
    this._waterShimmers = [];
    // Depth 1.5 berada di atas layer water (1) tetapi di bawah jembatan/dermaga pada layer paths (2)
    this._waterShimmerG = scene.add.graphics().setDepth(1.5);
    this._animTime = 0;

    this._unsubLang = eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this._refreshLabels());
  }

  populate(objectRecords, waterLayer = null, pathsLayer = null) {
    let idx = 0;
    for (const rec of objectRecords) {
      idx += 1;
      const textureKey = rec.props?.texture;
      if (!textureKey || !this.scene.textures.exists(textureKey)) continue;

      const sprite = this.scene.add.image(rec.x, rec.y, textureKey).setOrigin(0.5, 1);
      this._sprites.push(sprite);

      this.depthSortManager.register({
        getFootY: () => sprite.y,
        setDepth: (d) => sprite.setDepth(d),
      });

      const spec = OBJECT_SPECS[textureKey];
      if (spec?.colliders) {
        for (const box of spec.colliders) {
          this.collisionManager.addStaticBox(rec.x + box.ox, rec.y + box.oy, box.w, box.h);
        }
      }

      if (spec?.sway) {
        this._swayTargets.push({
          sprite,
          amp: spec.sway,
          phase: idx * 0.73,
          speed: 1.4 + (idx % 3) * 0.25,
        });
      }

      if (spec?.warmGlow) {
        const glow = this.scene.add
          .circle(rec.x, rec.y - 21, 17, 0xf4c96b, 0.16)
          .setDepth(5);
        this._sprites.push(glow);
        this._lanternGlows.push({ glow, phase: idx * 1.1 });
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

    if (waterLayer) {
      this._initWaterShimmers(waterLayer, pathsLayer);
    }
    this._spawnAmbientFireflies();
  }

  _initWaterShimmers(waterLayer, pathsLayer = null) {
    const tiles = [];
    waterLayer.forEachTile((t) => {
      if (t && t.index > 0) {
        // Lewati tile air yang tertutup jembatan/dermaga agar tidak ada kilau air di atas papan
        const overPath = pathsLayer?.getTileAt(t.x, t.y);
        if (overPath && overPath.index > 0) return;
        tiles.push({ x: t.getCenterX(), y: t.getCenterY() });
      }
    });
    if (tiles.length === 0) return;

    // Pilih maksimal 28 titik kilau tersebar sepanjang sungai agar super ringan di HP
    const step = Math.max(1, Math.floor(tiles.length / 28));
    for (let i = 0; i < tiles.length; i += step) {
      this._waterShimmers.push({
        baseX: tiles[i].x,
        baseY: tiles[i].y,
        phase: (i * 0.85) % (Math.PI * 2),
        len: 4 + (i % 4),
      });
    }
  }

  _spawnAmbientFireflies() {
    const zones = [
      { x: 440, y: 200 },
      { x: 605, y: 280 },
      { x: 360, y: 65 },
      { x: 185, y: 365 },
    ];

    for (let i = 0; i < 16; i += 1) {
      const base = zones[i % zones.length];
      const texKey = i % 2 === 0 ? 'px_mote_daya' : 'px_mote_gold';
      const x = base.x + ((i * 29) % 80) - 40;
      const y = base.y + ((i * 19) % 60) - 30;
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
    this._animTime += dt;

    // 1. Pohon & bambu bergoyang lembut ditiup angin tropis
    for (const s of this._swayTargets) {
      if (!s.sprite || !s.sprite.scene) continue;
      s.sprite.rotation = Math.sin(this._animTime * s.speed + s.phase) * s.amp;
    }

    // 2. Lentera desa berkedip hangat
    for (const l of this._lanternGlows) {
      if (!l.glow || !l.glow.scene) continue;
      const flick = 0.5 + 0.5 * Math.sin(this._animTime * 4.2 + l.phase);
      l.glow.setAlpha(0.12 + flick * 0.12);
      l.glow.setScale(0.95 + flick * 0.14);
    }

    // 3. Kilau arus air sungai mengalir lembut
    if (this._waterShimmerG && this._waterShimmerG.scene && this._waterShimmers.length > 0) {
      this._waterShimmerG.clear();
      for (const sh of this._waterShimmers) {
        const wave = (this._animTime * 1.4 + sh.phase) % (Math.PI * 2);
        const alpha = Math.max(0, Math.sin(wave)) * 0.55;
        if (alpha <= 0.05) continue;
        const dx = Math.cos(wave) * 3;
        const dy = Math.sin(wave * 0.5) * 2;
        this._waterShimmerG.fillStyle(0xc9fff4, alpha);
        this._waterShimmerG.fillRect(
          Math.round(sh.baseX - sh.len / 2 + dx),
          Math.round(sh.baseY + dy),
          sh.len,
          1,
        );
      }
    }

    // 4. Kunang-kunang & spora melayang
    for (const mote of this._ambientMotes) {
      if (!mote.sprite || !mote.sprite.scene) continue;
      mote.phase += dt * 1.6;
      mote.sprite.x = Math.round(mote.originX + Math.sin(mote.phase) * 9);
      mote.sprite.y = Math.round(mote.originY + Math.cos(mote.phase * 0.8) * 6);
      mote.sprite.alpha = 0.25 + (Math.sin(mote.phase * 1.4) + 1) * 0.32;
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
    if (this._waterShimmerG && this._waterShimmerG.scene) {
      this._waterShimmerG.destroy();
    }
    this._waterShimmerG = null;
    for (const s of this._sprites) {
      if (s && s.scene) s.destroy();
    }
    for (const l of this._labels) {
      if (l.textObj && l.textObj.scene) l.textObj.destroy();
    }
    for (const m of this._ambientMotes) {
      if (m.sprite && m.sprite.scene) m.sprite.destroy();
    }
    this._sprites = [];
    this._labels = [];
    this._ambientMotes = [];
    this._swayTargets = [];
    this._lanternGlows = [];
    this._waterShimmers = [];
  }
}
