import { DEFAULT_LANGUAGE, EVENTS, LANGUAGES } from '../config/constants.js';
import { id } from '../locales/id.js';
import { en } from '../locales/en.js';
import { eventBus } from './EventBus.js';

const DICTIONARIES = {
  [LANGUAGES.ID]: id,
  [LANGUAGES.EN]: en,
};

function resolvePath(obj, path) {
  if (!obj || typeof path !== 'string') return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

/**
 * Sistem lokalisasi terpusat.
 * Bahasa default: Bahasa Indonesia ('id'), alternatif: Bahasa Inggris ('en').
 */
class LocalizationManager {
  constructor() {
    this._language = DEFAULT_LANGUAGE;
  }

  getLanguage() {
    return this._language;
  }

  getSupportedLanguages() {
    return Object.keys(DICTIONARIES);
  }

  setLanguage(lang, { silent = false } = {}) {
    const nextLang = DICTIONARIES[lang] ? lang : DEFAULT_LANGUAGE;
    if (nextLang === this._language) return this._language;

    this._language = nextLang;
    if (!silent) {
      eventBus.emit(EVENTS.LANGUAGE_CHANGED, { language: this._language });
    }
    return this._language;
  }

  toggleLanguage() {
    const next = this._language === LANGUAGES.ID ? LANGUAGES.EN : LANGUAGES.ID;
    return this.setLanguage(next);
  }

  /**
   * Ambil teks terjemahan berdasarkan kunci dot-notation, dengan interpolasi `{param}`.
   * @param {string} key
   * @param {Record<string, string | number>} [params]
   * @returns {string}
   */
  t(key, params = {}) {
    const primary = resolvePath(DICTIONARIES[this._language], key);
    const fallback = resolvePath(DICTIONARIES[DEFAULT_LANGUAGE], key);
    const raw = primary !== undefined ? primary : fallback !== undefined ? fallback : key;

    if (typeof raw !== 'string') return String(raw);
    return raw.replace(/\{(\w+)\}/g, (_, token) =>
      params[token] !== undefined ? String(params[token]) : `{${token}}`,
    );
  }
}

export const i18n = new LocalizationManager();
export { LocalizationManager };
