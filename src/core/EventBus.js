/**
 * EventBus terpusat untuk komunikasi antar sistem secara longgar (decoupled).
 * Setiap panggilan `on()` mengembalikan fungsi unsubscribe agar cleanup scene aman.
 */
class EventBus {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this._listeners = new Map();
  }

  /**
   * Daftarkan listener untuk sebuah event.
   * @param {string} eventName
   * @param {Function} handler
   * @returns {() => void} Fungsi untuk membatalkan langganan.
   */
  on(eventName, handler) {
    if (typeof eventName !== 'string' || typeof handler !== 'function') {
      return () => {};
    }
    if (!this._listeners.has(eventName)) {
      this._listeners.set(eventName, new Set());
    }
    this._listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  }

  /**
   * Daftarkan listener satu kali jalan.
   * @param {string} eventName
   * @param {Function} handler
   * @returns {() => void}
   */
  once(eventName, handler) {
    const wrapper = (payload) => {
      this.off(eventName, wrapper);
      handler(payload);
    };
    return this.on(eventName, wrapper);
  }

  /**
   * Hapus listener tertentu.
   * @param {string} eventName
   * @param {Function} handler
   */
  off(eventName, handler) {
    const handlers = this._listeners.get(eventName);
    if (!handlers) return;
    handlers.delete(handler);
    if (handlers.size === 0) {
      this._listeners.delete(eventName);
    }
  }

  /**
   * Pancarkan event ke semua pendengar terdaftar.
   * @param {string} eventName
   * @param {*} [payload]
   */
  emit(eventName, payload) {
    const handlers = this._listeners.get(eventName);
    if (!handlers || handlers.size === 0) return;
    // Salin array agar aman jika handler melakukan off() saat dipanggil
    for (const handler of [...handlers]) {
      handler(payload);
    }
  }

  /**
   * Hapus semua listener (terutama untuk pengujian/reset penuh).
   */
  clear() {
    this._listeners.clear();
  }
}

export const eventBus = new EventBus();
export { EventBus };
