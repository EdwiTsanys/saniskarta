/**
 * DepthSortManager: menyortir depth objek & karakter berdasarkan posisi kaki (y)
 * agar karakter dapat terlihat berada di depan maupun di belakang bangunan & pohon.
 */
export class DepthSortManager {
  constructor() {
    /** @type {Array<{ getFootY: () => number, setDepth: (d: number) => void }>} */
    this._entries = [];
  }

  register(entry) {
    if (entry && typeof entry.getFootY === 'function' && typeof entry.setDepth === 'function') {
      this._entries.push(entry);
    }
  }

  update() {
    for (const entry of this._entries) {
      const depth = 10 + Math.round(entry.getFootY());
      entry.setDepth(depth);
    }
  }

  clear() {
    this._entries = [];
  }
}
