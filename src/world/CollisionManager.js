/**
 * CollisionManager: mengelola collision tilemap & kotak penghalang statis bangunan/objek.
 * Dilengkapi guard defensif agar aman terhadap urutan teardown Phaser 3.90+.
 */
export class CollisionManager {
  /**
   * @param {Phaser.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.staticGroup = scene.physics.add.staticGroup();
    this._colliders = [];
  }

  /**
   * Tambah penghalang statis berbentuk kotak (misal tapak bangunan, batang pohon, batu).
   */
  addStaticBox(x, y, width, height) {
    const zone = this.scene.add.zone(x, y, width, height);
    this.scene.physics.add.existing(zone, true);
    if (zone.body) {
      zone.body.setSize(width, height);
      zone.body.updateFromGameObject();
    }
    this.staticGroup.add(zone);
    return zone;
  }

  removeStaticBox(zone) {
    if (!zone) return;
    if (this.staticGroup && this.staticGroup.children) {
      this.staticGroup.remove(zone, false, false);
    }
    if (zone.scene) {
      zone.destroy();
    }
  }

  /**
   * Hubungkan entitas dengan collision layer tilemap dan seluruh static box.
   */
  bindEntity(entityPhysicsObj, tilemapCollisionLayer) {
    if (!entityPhysicsObj) return;

    if (tilemapCollisionLayer) {
      const tileCol = this.scene.physics.add.collider(entityPhysicsObj, tilemapCollisionLayer);
      this._colliders.push(tileCol);
    }
    if (this.staticGroup) {
      const staticCol = this.scene.physics.add.collider(entityPhysicsObj, this.staticGroup);
      this._colliders.push(staticCol);
    }
  }

  destroy() {
    for (const col of this._colliders) {
      if (col && col.world) {
        col.destroy();
      }
    }
    this._colliders = [];

    if (this.staticGroup && this.staticGroup.children) {
      this.staticGroup.clear(true, true);
    }
    this.staticGroup = null;
  }
}
