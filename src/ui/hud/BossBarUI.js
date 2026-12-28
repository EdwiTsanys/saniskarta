import { EVENTS, PALETTE, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { i18n } from '../../core/LocalizationManager.js';

/**
 * BossBarUI (Tahap 11.2 GDD):
 * Hanya tampil di bagian atas-tengah layar saat bertarung melawan Boss/Elite.
 * Menampilkan Nama Boss, Fase (I / II), HP Bar, dan Stagger Gauge.
 */
export class BossBarUI {
  constructor(scene) {
    this.scene = scene;
    this.lastPayload = null;

    const cx = VIEWPORT.WIDTH / 2;
    this.root = scene.add.container(cx, 38).setDepth(125).setVisible(false);

    this.bg = scene.add.graphics();
    this.nameText = scene.add
      .text(0, -18, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f4c96b',
        stroke: '#0a1211',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.phaseBadge = scene.add
      .text(176, -18, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#b67cff',
      })
      .setOrigin(1, 0.5);

    this.hpText = scene.add
      .text(0, 14, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        color: '#f3ead3',
      })
      .setOrigin(0.5);

    this.root.add([this.bg, this.nameText, this.phaseBadge, this.hpText]);

    this._unsubs = [
      eventBus.on(EVENTS.BOSS_HUD_UPDATE, (payload) => {
        this.lastPayload = payload;
        this._render();
      }),
      eventBus.on(EVENTS.BOSS_HUD_HIDE, () => {
        this.lastPayload = null;
        this.root.setVisible(false);
      }),
      eventBus.on(EVENTS.SCENE_CHANGED, () => {
        this.lastPayload = null;
        this.root.setVisible(false);
      }),
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => {
        if (this.lastPayload) this._render();
      }),
    ];
  }

  _render() {
    const p = this.lastPayload;
    if (!p) return;

    this.root.setVisible(true);
    const barW = 352;
    const hw = barW / 2;

    this.nameText.setText(`${i18n.t(p.nameKey)} — ${i18n.t(p.titleKey)}`);
    this.phaseBadge
      .setText(i18n.t('dungeon.phaseLabel', { phase: p.phase === 2 ? 'II' : 'I' }))
      .setColor(p.phase === 2 ? '#d68fff' : '#4de1c1');
    this.hpText.setText(`${p.hp} / ${p.maxHp}`);

    const hpRatio = Math.max(0, Math.min(1, p.hp / p.maxHp));
    const staggerRatio = p.isStaggered ? 1 : Math.max(0, Math.min(1, p.stagger / p.maxStagger));

    this.bg.clear();
    // Bingkai luar kayu gelap
    this.bg.fillStyle(PALETTE.WOOD_DARK, 0.94);
    this.bg.fillRect(-hw - 10, -28, barW + 20, 50);
    this.bg.lineStyle(2, p.phase === 2 ? PALETTE.NODA_VIOLET : PALETTE.WOOD_BORDER, 1);
    this.bg.strokeRect(-hw - 10, -28, barW + 20, 50);

    // HP Bar
    this.bg.fillStyle(0x0c1413, 1);
    this.bg.fillRect(-hw, -6, barW, 12);
    this.bg.fillStyle(p.phase === 2 ? 0xa33bb8 : PALETTE.HP_RED, 1);
    this.bg.fillRect(-hw + 1, -5, Math.round((barW - 2) * hpRatio), 10);
    this.bg.lineStyle(1, PALETTE.WOOD_BORDER, 0.65);
    this.bg.strokeRect(-hw, -6, barW, 12);

    // Stagger Gauge
    this.bg.fillStyle(0x0c1413, 1);
    this.bg.fillRect(-hw, 7, barW, 4);
    this.bg.fillStyle(PALETTE.STAGGER_GOLD, 1);
    this.bg.fillRect(-hw + 1, 8, Math.round((barW - 2) * staggerRatio), 2);
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
