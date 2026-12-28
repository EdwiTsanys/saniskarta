import { VIEWPORT } from '../config/constants.js';
import { ensureDesaAwalTileset, ensurePesisirSelatanTileset } from './TilesetGenerator.js';

/**
 * TilemapManager: memuat map Tiled JSON, membangun layer tile (ground, paths, water,
 * decor, collision), serta mengekstrak daftar objek dunia (`world_objects`).
 */
export class TilemapManager {
  /**
   * @param {Phaser.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.map = null;
    this.layers = {};
    this.objects = [];
    this.worldWidth = VIEWPORT.WIDTH;
    this.worldHeight = VIEWPORT.HEIGHT;
  }

  /**
   * Muat dan bangun tilemap berdasarkan key cache Phaser.
   * @param {string} mapKey
   * @param {string} tilesetName
   * @param {string} tilesetTextureKey
   */
  build(mapKey, tilesetName = 'tileset_desa_awal', tilesetTextureKey = 'tileset_desa_awal') {
    ensureDesaAwalTileset(this.scene);
    ensurePesisirSelatanTileset(this.scene);

    this.map = this.scene.make.tilemap({ key: mapKey });
    const tileset = this.map.addTilesetImage(tilesetName, tilesetTextureKey, 16, 16, 0, 0);

    this.layers.ground = this.map.createLayer('ground', tileset, 0, 0)?.setDepth(0);
    // Air sungai/laut berada di bawah layer paths agar jembatan bambu & dermaga kayu tampil utuh di atas air!
    this.layers.water = this.map.createLayer('water', tileset, 0, 0)?.setDepth(1);
    this.layers.paths = this.map.createLayer('paths', tileset, 0, 0)?.setDepth(2);
    this.layers.decor = this.map.createLayer('decor', tileset, 0, 0)?.setDepth(3);
    this.layers.collision = this.map.createLayer('collision', tileset, 0, 0)?.setVisible(false);

    if (this.layers.collision) {
      this.layers.collision.setCollisionByExclusion([-1, 0]);
    }

    this.worldWidth = this.map.widthInPixels;
    this.worldHeight = this.map.heightInPixels;

    const objLayer = this.map.getObjectLayer('world_objects');
    this.objects = (objLayer?.objects || []).map((obj) => ({
      id: obj.id,
      name: obj.name,
      type: obj.type,
      x: obj.x,
      y: obj.y,
      props: this._propsToMap(obj.properties),
    }));

    return this;
  }

  getSpawnPoint(spawnName = 'player_spawn') {
    const found = this.objects.find((o) => o.type === 'spawn' && o.name === spawnName);
    if (found) return { x: found.x, y: found.y };
    return { x: this.worldWidth / 2, y: this.worldHeight / 2 };
  }

  getObjectsByTypes(types) {
    return this.objects.filter((o) => types.includes(o.type));
  }

  _propsToMap(properties = []) {
    const out = {};
    for (const prop of properties) {
      out[prop.name] = prop.value;
    }
    return out;
  }

  destroy() {
    if (this.map) {
      this.map.destroy();
      this.map = null;
    }
    this.layers = {};
    this.objects = [];
  }
}
