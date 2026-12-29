import { EVENTS, PALETTE, SCENES, VIEWPORT, WEATHER_TYPES } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { DISCOVERY_LIST } from '../../data/discoveries.js';
import { getQuestDef } from '../../data/quests.js';
import { getRegionDef } from '../../data/regions.js';
import { virtualInput } from '../../core/VirtualInputState.js';

const WEATHER_ICONS = {
  [WEATHER_TYPES.CLEAR]: '☀',
  [WEATHER_TYPES.CLOUDY]: '☁',
  [WEATHER_TYPES.LIGHT_RAIN]: '☂',
  [WEATHER_TYPES.HEAVY_RAIN]: '⛈',
};

/**
 * WorldInfoHUD (Desain Modern RPG PC + Mobile):
 * - Kiri Atas:
 *   1. Ikon Gerigi Pengaturan [ESC]
 *   2. Preview Mini-Map Live [M] (klik buka Peta Dunia) + nama wilayah
 *   3. Preview Jurnal / Quest Tracker Aktif [L] (klik buka Jurnal)
 * - Kanan Atas:
 *   1. Deretan Ikon Menu klik/sentuh ber-badge hotkey:
 *      Karakter [C], Tas [I], Tempa [K], Jurnal [L], Peta [M], Toggle Analog [HP]
 *   2. Bar ringkas Waktu, Cuaca, Keping & Serpihan Daya
 */
export class WorldInfoHUD {
  constructor(scene, onTouchToggled = null) {
    this.scene = scene;
    this.onTouchToggled = onTouchToggled;
    this.lastTimeWeather = null;
    this._playerDotAccum = 0;
    this.root = scene.add.container(0, 0).setDepth(115).setVisible(false);

    this._buildTopLeftWidgets();
    this._buildTopRightIconBar();

    this._unsubs = [
      eventBus.on(EVENTS.SCENE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.SAVE_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.REGION_ENTERED, () => this.refresh()),
      eventBus.on(EVENTS.QUEST_ACCEPTED, () => this.refresh()),
      eventBus.on(EVENTS.QUEST_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.QUEST_COMPLETED, () => this.refresh()),
      eventBus.on(EVENTS.DISCOVERY_UNLOCKED, () => this.refresh()),
      eventBus.on(EVENTS.ECONOMY_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.TIME_WEATHER_UPDATED, (snap) => {
        this.lastTimeWeather = snap;
        this._refreshTimeBar();
      }),
    ];

    this.refresh();
  }

  _createIconButton({ x, y, size = 34, badge = '', drawIcon, onClick }) {
    const bg = this.scene.add.graphics();
    const redraw = (highlighted = false, active = false) => {
      bg.clear();
      bg.fillStyle(active ? 0x1d473e : highlighted ? 0x263835 : PALETTE.WOOD_DARK, 0.92);
      bg.fillRect(x - size / 2, y - size / 2, size, size);
      bg.lineStyle(2, active ? PALETTE.DAYA_CYAN : highlighted ? PALETTE.TROPICAL_SUN : PALETTE.WOOD_BORDER, 0.95);
      bg.strokeRect(x - size / 2 + 1, y - size / 2 + 1, size - 2, size - 2);
    };
    redraw(false, false);

    const iconG = this.scene.add.graphics();
    drawIcon(iconG, x, y);

    // Badge hotkey kecil di pojok atas kanan ikon (misal I, M, C, K, L, ESC)
    const badgeW = Math.max(14, badge.length * 6 + 4);
    const bx = x + size / 2 - badgeW + 3;
    const by = y - size / 2 - 4;
    const badgeBg = this.scene.add.graphics();
    badgeBg.fillStyle(0x0b1514, 0.96);
    badgeBg.fillRect(bx, by, badgeW, 12);
    badgeBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.9);
    badgeBg.strokeRect(bx, by, badgeW, 12);

    const badgeText = this.scene.add
      .text(bx + badgeW / 2, by + 6, badge, {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    const hit = this.scene.add
      .rectangle(x, y, size + 4, size + 4, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    hit.on('pointerover', () => redraw(true, hit.getData('active')));
    hit.on('pointerout', () => redraw(false, hit.getData('active')));
    hit.on('pointerdown', () => {
      if (gameState.isAnyModalOpen()) return;
      onClick();
    });

    this.root.add([bg, iconG, badgeBg, badgeText, hit]);
    return {
      bg,
      iconG,
      hit,
      setActive: (active) => {
        hit.setData('active', active);
        redraw(false, active);
      },
    };
  }

  _buildTopLeftWidgets() {
    // 1. Tombol Gerigi Pengaturan di pojok kiri atas (badge ESC)
    this.btnSettings = this._createIconButton({
      x: 30,
      y: 30,
      size: 40,
      badge: 'ESC',
      drawIcon: (g, cx, cy) => {
        // Ikon gerigi pixel-art
        g.fillStyle(0xf3ead3, 1);
        g.fillRect(cx - 2, cy - 9, 4, 18);
        g.fillRect(cx - 9, cy - 2, 18, 4);
        g.fillRect(cx - 7, cy - 7, 14, 14);
        g.fillStyle(PALETTE.WOOD_DARK, 1);
        g.fillCircle(cx, cy, 4);
        g.lineStyle(2, 0xf4c96b, 1);
        g.strokeCircle(cx, cy, 5);
      },
      onClick: () => eventBus.emit(EVENTS.UI_OPEN_SETTINGS, {}),
    });

    // 2. Preview Mini-Map Live [M] di sebelah kanan Gerigi (x: 54..136, y: 10..92)
    this.miniMapRect = { x: 54, y: 10, w: 82, h: 72 };
    this.miniMapG = this.scene.add.graphics();
    this.miniMapDotsG = this.scene.add.graphics();
    this.miniMapPlayerDot = this.scene.add.circle(95, 46, 3, PALETTE.TROPICAL_SUN);
    this.miniMapPlayerDot.setStrokeStyle(1, 0x091110);

    const mmBadgeBg = this.scene.add.graphics();
    mmBadgeBg.fillStyle(0x0b1514, 0.96);
    mmBadgeBg.fillRect(122, 6, 16, 12);
    mmBadgeBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.9);
    mmBadgeBg.strokeRect(122, 6, 16, 12);
    const mmBadgeTxt = this.scene.add
      .text(130, 12, 'M', {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    this.miniMapRegionText = this.scene.add
      .text(95, 89, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#4de1c1',
        backgroundColor: 'rgba(16, 29, 28, 0.85)',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5, 0);

    const mmHit = this.scene.add
      .rectangle(95, 50, 86, 86, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    mmHit.on('pointerdown', () => {
      if (gameState.isAnyModalOpen()) return;
      if (gameState.activeSceneKey === SCENES.DUNGEON) return;
      eventBus.emit(EVENTS.UI_OPEN_MODAL, { modal: 'worldMap' });
    });

    this.root.add([
      this.miniMapG,
      this.miniMapDotsG,
      this.miniMapPlayerDot,
      mmBadgeBg,
      mmBadgeTxt,
      this.miniMapRegionText,
      mmHit,
    ]);

    // 3. Preview Jurnal & Quest Tracker Aktif [L] di bawah Mini-Map (x: 12..216, y: 108..164)
    this.trackerBg = this.scene.add.graphics();
    this.trackerTitle = this.scene.add.text(20, 113, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#f4c96b',
      wordWrap: { width: 174 },
    });
    this.trackerSub = this.scene.add.text(20, 129, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '9px',
      color: '#f3ead3',
      wordWrap: { width: 186 },
      lineSpacing: 2,
    });

    const trBadgeBg = this.scene.add.graphics();
    trBadgeBg.fillStyle(0x0b1514, 0.96);
    trBadgeBg.fillRect(198, 104, 16, 12);
    trBadgeBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.9);
    trBadgeBg.strokeRect(198, 104, 16, 12);
    const trBadgeTxt = this.scene.add
      .text(206, 110, 'L', {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    const trHit = this.scene.add
      .rectangle(112, 136, 200, 56, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    trHit.on('pointerdown', () => {
      if (gameState.isAnyModalOpen()) return;
      eventBus.emit(EVENTS.UI_OPEN_MODAL, { modal: 'journal' });
    });

    this.root.add([this.trackerBg, this.trackerTitle, this.trackerSub, trBadgeBg, trBadgeTxt, trHit]);
  }

  _buildTopRightIconBar() {
    // Ringkas & besar untuk jari HP: Tas [I], Tempa [K], Toggle Analog [HP]
    // (Tombol Fullscreen [⛶] memakai tombol global di pojok kanan atas dalam #game-container agar tidak dobel!)
    const startX = VIEWPORT.WIDTH - 196;
    const y = 30;
    const step = 48;

    // 1. Tas & Perlengkapan [I]
    this.btnInv = this._createIconButton({
      x: startX,
      y,
      size: 40,
      badge: 'I',
      drawIcon: (g, cx, cy) => {
        // Ikon tas petualang pixel-art
        g.lineStyle(2, 0xc9a152, 1);
        g.strokeRect(cx - 4, cy - 10, 8, 4);
        g.fillStyle(0x8c5a34, 1);
        g.fillRect(cx - 8, cy - 6, 16, 14);
        g.fillStyle(0xb87a4b, 1);
        g.fillRect(cx - 7, cy - 5, 14, 6);
        g.fillStyle(0xf4c96b, 1);
        g.fillRect(cx - 2, cy, 4, 4);
      },
      onClick: () => eventBus.emit(EVENTS.UI_OPEN_MODAL, { modal: 'inventory' }),
    });

    // 2. Tempa & Kerajinan [K]
    this.btnCraft = this._createIconButton({
      x: startX + step,
      y,
      size: 40,
      badge: 'K',
      drawIcon: (g, cx, cy) => {
        // Ikon paron / palu tempa
        g.fillStyle(0x96a8ad, 1);
        g.fillRect(cx - 9, cy - 4, 18, 5);
        g.fillRect(cx - 5, cy + 1, 10, 4);
        g.fillRect(cx - 7, cy + 5, 14, 3);
        g.fillStyle(0xf27d3b, 1);
        g.fillRect(cx - 3, cy - 8, 6, 3);
      },
      onClick: () => eventBus.emit(EVENTS.UI_OPEN_MODAL, { modal: 'craft' }),
    });

    // 3. Toggle Kontrol Sentuh / Analog [HP]
    this.btnTouchToggle = this._createIconButton({
      x: startX + step * 2,
      y,
      size: 40,
      badge: 'HP',
      drawIcon: (g, cx, cy) => {
        // Ikon joystick / gamepad
        g.fillStyle(0x4de1c1, 1);
        g.fillRect(cx - 8, cy - 4, 16, 9);
        g.fillStyle(0x0b1514, 1);
        g.fillRect(cx - 5, cy - 1, 4, 3);
        g.fillStyle(0xf4c96b, 1);
        g.fillRect(cx + 3, cy - 2, 2, 2);
        g.fillRect(cx + 5, cy, 2, 2);
      },
      onClick: () => {
        const nowOn = virtualInput.toggleTouchEnabled();
        this.btnTouchToggle.setActive(nowOn);
        this.onTouchToggled?.(nowOn);
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t(nowOn ? 'hud.touchEnabledToast' : 'hud.touchDisabledToast'),
          duration: 1800,
        });
      },
    });

    // Bar Waktu, Cuaca, & Mata Uang di bawah deretan ikon kanan atas
    this.infoBg = this.scene.add.graphics();
    this.envText = this.scene.add
      .text(VIEWPORT.WIDTH - 14, 58, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#f3ead3',
      })
      .setOrigin(1, 0);
    this.walletText = this.scene.add
      .text(VIEWPORT.WIDTH - 14, 72, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(1, 0);

    this.root.add([this.infoBg, this.envText, this.walletText]);
  }

  async _toggleFullscreen() {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement) {
        const el = document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen();
        }
        // Coba kunci layar ke Landscape saat masuk fullscreen di HP
        if (window.screen?.orientation?.lock) {
          window.screen.orientation.lock('landscape').catch(() => { });
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
      setTimeout(() => this.scene?.scale?.refresh(), 180);
    } catch {
      // Abaikan jika browser iOS tidak mendukung Fullscreen API
    }
  }

  _drawMiniMapTerrain() {
    const { x, y, w, h } = this.miniMapRect;
    const g = this.miniMapG;
    g.clear();

    const sceneKey = gameState.activeSceneKey;
    const regionId = gameState.saveData?.world?.currentRegionId || 'desa_awal';

    // Latar wilayah skematik
    if (sceneKey === SCENES.DUNGEON) {
      g.fillStyle(0x1b2126, 0.94);
      g.fillRect(x, y, w, h);
      g.fillStyle(0x303b42, 1);
      g.fillRect(x + 28, y + 8, 26, 56);
      g.fillRect(x + 10, y + 28, 22, 16);
      g.fillStyle(0x8b4bc9, 0.9);
      g.fillCircle(x + 41, y + 14, 4); // Altar Boss
    } else if (sceneKey === SCENES.HOME) {
      g.fillStyle(0x3a6e3c, 0.94);
      g.fillRect(x, y, w, h);
      g.fillStyle(0x6e472b, 1);
      g.fillRect(x + 16, y + 8, 50, 30); // Interior rumah
      g.fillStyle(0x52341e, 1);
      g.fillRect(x + 14, y + 44, 24, 18); // Kebun herbal
    } else if (regionId === 'hutan_purba') {
      g.fillStyle(0x1f4a33, 0.94);
      g.fillRect(x, y, w, h);
      g.fillStyle(0x21637a, 0.9);
      g.fillRect(x + 2, y + 24, w - 4, 8); // Sungai berkabut
      g.fillStyle(0x785e43, 0.85);
      g.fillRect(x + 38, y + 8, 6, 58);
      g.fillStyle(0x8b4bc9, 0.95);
      g.fillCircle(x + 18, y + 14, 3); // Gua Tirta Purba
      g.fillStyle(0x4de1c1, 1);
      g.fillCircle(x + 41, y + 39, 3); // Batu Prasasti
    } else if (regionId === 'pesisir_selatan') {
      // Pesisir Selatan: rumput utara, pantai pasir, laut biru selatan, dermaga kayu, & Watu Layar
      g.fillStyle(0x4b8747, 0.94);
      g.fillRect(x, y, w, 28);
      g.fillStyle(0xd9b879, 0.96);
      g.fillRect(x, y + 28, w, 22);
      g.fillStyle(0x1a7396, 0.96);
      g.fillRect(x, y + 48, w, h - 48);
      g.fillStyle(0x8c5a34, 1);
      g.fillRect(x + 24, y + 44, 8, 14); // Dermaga kayu
      g.fillStyle(0x96a8ad, 1);
      g.fillCircle(x + 68, y + 24, 4); // Monolit Watu Layar
      g.fillStyle(0x4de1c1, 1);
      g.fillCircle(x + 39, y + 27, 3); // Batu Prasasti Pesisir
    } else {
      // Desa Awal
      g.fillStyle(0x3b7840, 0.94);
      g.fillRect(x, y, w, h);
      g.fillStyle(0x2c7894, 0.9);
      g.fillRect(x + 56, y + 2, 10, h - 4); // Sungai timur
      g.fillStyle(0x9e7850, 0.85);
      g.fillRect(x + 18, y + 32, 46, 5);
      g.fillRect(x + 38, y + 4, 6, 36);
      g.fillStyle(0x8c5a34, 1);
      g.fillRect(x + 14, y + 16, 12, 10); // Rumah pemain
      g.fillStyle(0x4de1c1, 1);
      g.fillCircle(x + 50, y + 30, 3); // Batu Prasasti
    }

    // Bingkai Mini-Map
    g.lineStyle(2, PALETTE.DAYA_CYAN, 0.9);
    g.strokeRect(x, y, w, h);
    // Penunjuk utara kecil
    g.fillStyle(0xf4c96b, 1);
    g.fillRect(x + w / 2 - 2, y - 1, 4, 3);
  }

  _refreshQuestTracker() {
    const qs = gameState.runtime.questSystem;
    const ds = gameState.runtime.discoverySystem;

    let title = '';
    let sub = '';

    if (qs && qs.active.length > 0) {
      // Prioritaskan Misi Utama
      const mainRec =
        qs.active.find((q) => getQuestDef(q.questId)?.kind === 'main') || qs.active[0];
      const def = getQuestDef(mainRec.questId);
      if (def) {
        title = `◆ ${i18n.t(def.titleKey)}`;
        if (qs.isReadyToTurnIn(def.id)) {
          sub = `✓ ${i18n.t(def.turnInLabelKey)}`;
        } else {
          const nextObj =
            def.objectives.find((o) => (mainRec.progress[o.id] || 0) < o.required) ||
            def.objectives[0];
          const cur = mainRec.progress[nextObj.id] || 0;
          sub = `• ${i18n.t(nextObj.labelKey)} (${cur}/${nextObj.required})`;
        }
      }
    } else {
      const unlocked = ds ? ds.unlockedIds.size : 0;
      title = `◆ ${i18n.t('hud.journalPreviewTitle')}`;
      sub = i18n.t('hud.journalPreviewSub', { found: unlocked, total: DISCOVERY_LIST.length });
    }

    this.trackerTitle.setText(title);
    this.trackerSub.setText(sub);

    const h = Math.max(44, Math.ceil(this.trackerTitle.height + this.trackerSub.height) + 18);
    this.trackerBg.clear();
    this.trackerBg.fillStyle(PALETTE.WOOD_DARK, 0.84);
    this.trackerBg.fillRect(12, 108, 200, h);
    this.trackerBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.75);
    this.trackerBg.strokeRect(12, 108, 200, h);
  }

  _refreshTimeBar() {
    const save = gameState.saveData;
    if (!save) return;

    if (gameState.activeSceneKey === SCENES.DUNGEON) {
      this.envText.setText(i18n.t('dungeon.gua_tirta_purba.subtitle'));
    } else if (this.lastTimeWeather) {
      const icon = WEATHER_ICONS[this.lastTimeWeather.weather] || '☀';
      const periodLabel = i18n.t(`time.${this.lastTimeWeather.period}`);
      const weatherLabel = i18n.t(`weather.${this.lastTimeWeather.weather}`);
      this.envText.setText(`${this.lastTimeWeather.clock} • ${periodLabel} • ${icon} ${weatherLabel}`);
    } else {
      this.envText.setText('08:00');
    }

    const econ = gameState.runtime.economy;
    const keping = econ?.keping ?? save.economy?.keping ?? 0;
    const daya = econ?.serpihanDaya ?? save.economy?.serpihanDaya ?? 0;
    this.walletText.setText(
      `${keping} ${i18n.t('currencies.keping')}  •  ${daya} ${i18n.t('currencies.serpihan_daya')}`,
    );

    const w = Math.max(Math.ceil(this.envText.width), Math.ceil(this.walletText.width)) + 16;
    this.infoBg.clear();
    this.infoBg.fillStyle(PALETTE.WOOD_DARK, 0.84);
    this.infoBg.fillRect(VIEWPORT.WIDTH - w - 10, 54, w, 34);
    this.infoBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.65);
    this.infoBg.strokeRect(VIEWPORT.WIDTH - w - 10, 54, w, 34);
  }

  update(deltaMs) {
    if (!this.root.visible) return;
    this._playerDotAccum += deltaMs;
    if (this._playerDotAccum < 120) return;
    this._playerDotAccum = 0;

    const player = gameState.runtime.player;
    if (!player) return;

    // Ukuran world perkiraan per scene untuk proyeksi live dot pada Mini-Map
    let worldW = 44 * 16;
    let worldH = 32 * 16;
    const sk = gameState.activeSceneKey;
    const regionId = gameState.saveData?.world?.currentRegionId || 'desa_awal';
    if (sk === SCENES.HOME) {
      worldW = 26 * 16;
      worldH = 22 * 16;
    } else if (sk === SCENES.DUNGEON) {
      worldW = 44 * 16;
      worldH = 36 * 16;
    } else if (regionId === 'hutan_purba' || regionId === 'pesisir_selatan') {
      worldW = 48 * 16;
      worldH = 34 * 16;
    }

    const rx = Math.max(0.05, Math.min(0.95, player.x / worldW));
    const ry = Math.max(0.05, Math.min(0.95, player.y / worldH));
    const { x, y, w, h } = this.miniMapRect;
    this.miniMapPlayerDot.setPosition(Math.round(x + rx * w), Math.round(y + ry * h));

    // Render titik radar live NPC (hijau), Peti belum dibuka (emas), & Musuh/Boss (merah)
    const dg = this.miniMapDotsG;
    if (dg && dg.scene) {
      dg.clear();
      const ents = gameState.runtime.worldEntities;
      if (ents) {
        const plot = (wx, wy, color, size = 2) => {
          const px = Math.round(x + Math.max(0.05, Math.min(0.95, wx / worldW)) * w);
          const py = Math.round(y + Math.max(0.05, Math.min(0.95, wy / worldH)) * h);
          dg.fillStyle(color, 0.95);
          dg.fillRect(px - Math.floor(size / 2), py - Math.floor(size / 2), size, size);
        };

        // Peti belum dibuka (emas) & Warung Desa (oranye hangat)
        for (const it of ents.interactables || []) {
          if (it.kind === 'chest' && !it.opened) {
            plot(it.x, it.y, 0xf4c96b, 3);
          } else if (it.kind === 'shop') {
            plot(it.x, it.y, 0xf27d3b, 4);
          }
        }
        // NPC (hijau terang)
        for (const npc of ents.npcs || []) {
          plot(npc.x, npc.y, 0x8fd14f, 3);
        }
        // Musuh & Boss hidup (merah)
        for (const enemy of ents.enemies || []) {
          if (typeof enemy.isAlive === 'function' ? enemy.isAlive() : enemy.hp > 0) {
            plot(enemy.x, enemy.y, 0xe05252, enemy.isBoss ? 4 : 2);
          }
        }
      }
    }
  }

  refresh() {
    const inWorld = gameState.activeSceneKey === SCENES.WORLD;
    const inDungeon = gameState.activeSceneKey === SCENES.DUNGEON;
    const inHome = gameState.activeSceneKey === SCENES.HOME;
    const visible = (inWorld || inDungeon || inHome) && Boolean(gameState.saveData);
    this.root.setVisible(visible);
    if (!visible) return;

    const save = gameState.saveData;
    if (inDungeon) {
      this.miniMapRegionText.setText(i18n.t('dungeon.gua_tirta_purba.name'));
    } else if (inHome) {
      this.miniMapRegionText.setText(i18n.t('home.title'));
    } else {
      const regionId = save.world?.currentRegionId || 'desa_awal';
      const regionDef = getRegionDef(regionId);
      this.miniMapRegionText.setText(`${i18n.t(regionDef.nameKey)}`);
    }

    this.btnTouchToggle.setActive(virtualInput.touchEnabled);
    this._drawMiniMapTerrain();
    this._refreshQuestTracker();
    this._refreshTimeBar();
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
