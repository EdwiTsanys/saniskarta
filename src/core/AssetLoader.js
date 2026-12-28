import Phaser from 'phaser';
import desaAwalMapData from '../assets/maps/desa-awal.json';
import guaTirtaMapData from '../assets/maps/gua-tirta-purba.json';
import hutanPurbaMapData from '../assets/maps/hutan-purba.json';
import pesisirSelatanMapData from '../assets/maps/pesisir-selatan.json';
import rumahPemainMapData from '../assets/maps/rumah-pemain.json';

/**
 * Sistem pemuatan asset terstruktur SANISKARA.
 * Memisahkan manifest asset eksternal dari map JSON & tekstur pixel-art inti.
 */
export const ASSET_MANIFEST = {
  images: [],
  spritesheets: [],
  tilemaps: [
    {
      key: 'map_desa_awal',
      data: desaAwalMapData,
    },
    {
      key: 'map_hutan_purba',
      data: hutanPurbaMapData,
    },
    {
      key: 'map_pesisir_selatan',
      data: pesisirSelatanMapData,
    },
    {
      key: 'map_gua_tirta_purba',
      data: guaTirtaMapData,
    },
    {
      key: 'map_rumah_pemain',
      data: rumahPemainMapData,
    },
  ],
  audio: [],
};

/**
 * Muat asset dari manifest eksternal pada tahap PreloadScene.
 * @param {Phaser.Scene} scene
 */
export function queueManifestAssets(scene) {
  for (const img of ASSET_MANIFEST.images) {
    scene.load.image(img.key, img.url);
  }
  for (const sheet of ASSET_MANIFEST.spritesheets) {
    scene.load.spritesheet(sheet.key, sheet.url, sheet.frameConfig);
  }
  for (const map of ASSET_MANIFEST.tilemaps) {
    if (map.data && !scene.cache.tilemap.exists(map.key)) {
      scene.cache.tilemap.add(map.key, {
        format: Phaser.Tilemaps.Formats.TILED_JSON,
        data: map.data,
      });
    } else if (map.url) {
      scene.load.tilemapTiledJSON(map.key, map.url);
    }
  }
  for (const audio of ASSET_MANIFEST.audio) {
    scene.load.audio(audio.key, audio.url);
  }
}

/**
 * Menghasilkan tekstur pixel-art dasar (emblem Daya Saniskara & partikel kunang-kunang).
 * @param {Phaser.Scene} scene
 */
export function generateCorePixelTextures(scene) {
  if (!scene.textures.exists('px_emblem_saniskara')) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x1a2e2b, 1);
    g.fillRect(14, 2, 4, 28);
    g.fillRect(2, 14, 28, 4);

    g.fillStyle(0xc9a152, 1);
    const diamondOuter = [
      [15, 2, 2, 2],
      [13, 4, 6, 2],
      [11, 6, 10, 2],
      [9, 8, 14, 2],
      [7, 10, 18, 2],
      [5, 12, 22, 2],
      [3, 14, 26, 4],
      [5, 18, 22, 2],
      [7, 20, 18, 2],
      [9, 22, 14, 2],
      [11, 24, 10, 2],
      [13, 26, 6, 2],
      [15, 28, 2, 2],
    ];
    for (const [x, y, w, h] of diamondOuter) {
      g.fillRect(x, y, w, h);
    }

    g.fillStyle(0x233c37, 1);
    const diamondInner = [
      [14, 6, 4, 2],
      [12, 8, 8, 2],
      [10, 10, 12, 2],
      [8, 12, 16, 2],
      [6, 14, 20, 4],
      [8, 18, 16, 2],
      [10, 20, 12, 2],
      [12, 22, 8, 2],
      [14, 24, 4, 2],
    ];
    for (const [x, y, w, h] of diamondInner) {
      g.fillRect(x, y, w, h);
    }

    g.fillStyle(0x4de1c1, 1);
    g.fillRect(14, 10, 4, 12);
    g.fillRect(10, 14, 12, 4);
    g.fillStyle(0xf4e3a3, 1);
    g.fillRect(14, 14, 4, 4);

    g.fillStyle(0xf4c96b, 1);
    g.fillRect(15, 0, 2, 2);
    g.fillRect(15, 30, 2, 2);
    g.fillRect(0, 15, 2, 2);
    g.fillRect(30, 15, 2, 2);

    g.generateTexture('px_emblem_saniskara', 32, 32);
    g.destroy();
  }

  if (!scene.textures.exists('px_mote_daya')) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x4de1c1, 0.35);
    g.fillRect(0, 1, 4, 2);
    g.fillRect(1, 0, 2, 4);
    g.fillStyle(0xd8fff6, 1);
    g.fillRect(1, 1, 2, 2);
    g.generateTexture('px_mote_daya', 4, 4);
    g.destroy();
  }

  if (!scene.textures.exists('px_mote_gold')) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xf4c96b, 0.4);
    g.fillRect(0, 1, 4, 2);
    g.fillRect(1, 0, 2, 4);
    g.fillStyle(0xfff4c9, 1);
    g.fillRect(1, 1, 2, 2);
    g.generateTexture('px_mote_gold', 4, 4);
    g.destroy();
  }
}
