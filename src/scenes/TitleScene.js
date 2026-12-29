import Phaser from 'phaser';
import { EVENTS, GAME_VERSION, PALETTE, SCENES, VIEWPORT } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { gameState } from '../core/GameState.js';
import { i18n } from '../core/LocalizationManager.js';
import { PixelButton } from '../ui/components/PixelButton.js';

/**
 * TitleScene: layar utama SANISKARA dengan nuansa tropis cerah-hangat & kontras mistis.
 * - "Mulai Petualangan Baru" -> CharacterCreateScene (kustomisasi layered sprite)
 * - "Lanjutkan Petualangan" -> WorldScene (Desa Awal)
 */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.TITLE });
    this._unsubs = [];
    this._motes = [];
    this._isTransitioning = false;
  }

  create() {
    const cx = VIEWPORT.WIDTH / 2;
    this._motes = [];
    this._isTransitioning = false;
    gameState.setActiveScene(SCENES.TITLE);
    this.cameras.main.fadeIn(260, 10, 18, 17);

    this._drawBackdrop();
    this._spawnAmbientMotes();

    this.emblem = this.add.image(cx, 92, 'px_emblem_saniskara').setScale(3);
    this.tweens.add({
      targets: this.emblem,
      y: 86,
      duration: 2400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });

    this.titleText = this.add
      .text(cx, 162, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#f4c96b',
        stroke: '#0a1211',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.subtitleText = this.add
      .text(cx, 198, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#4de1c1',
      })
      .setOrigin(0.5);

    this.taglineText = this.add
      .text(cx, 222, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: '#c9be9f',
      })
      .setOrigin(0.5);

    this.saveInfoText = this.add
      .text(cx, 256, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: '#f3ead3',
        backgroundColor: '#132422',
        padding: { x: 12, y: 5 },
      })
      .setOrigin(0.5);

    this.btnContinue = new PixelButton(this, {
      x: cx,
      y: 306,
      width: 280,
      height: 40,
      label: '',
      variant: 'primary',
      onClick: () => this._handleContinue(),
    });

    this.btnNewGame = new PixelButton(this, {
      x: cx,
      y: 356,
      width: 280,
      height: 40,
      label: '',
      variant: 'secondary',
      onClick: () => this._handleNewGame(),
    });

    this.btnSettings = new PixelButton(this, {
      x: cx,
      y: 406,
      width: 280,
      height: 38,
      label: '',
      variant: 'secondary',
      onClick: () => eventBus.emit(EVENTS.UI_OPEN_SETTINGS, {}),
    });

    // Tombol Hubungi Kami / Kirim Saran (tanpa memajang alamat email di layar)
    this.btnContactUs = new PixelButton(this, {
      x: VIEWPORT.WIDTH - 148,
      y: VIEWPORT.HEIGHT - 64,
      width: 260,
      height: 30,
      label: '',
      fontSize: '11px',
      variant: 'secondary',
      onClick: () => this._handleContactUs(),
    });

    // Tombol Ikon Mute / Unmute Musik di pojok kanan atas (sejajar sebelah kiri tombol Fullscreen)
    this._savedBgmVolume = gameState.settings?.bgmVolume > 0 ? gameState.settings.bgmVolume : 0.7;
    this.btnMuteMusic = new PixelButton(this, {
      x: VIEWPORT.WIDTH - 68,
      y: 28,
      width: 36,
      height: 36,
      label: '🔊',
      fontSize: '16px',
      variant: 'secondary',
      onClick: () => this._toggleMuteMusic(),
    });

    this.phaseBox = this.add.graphics();
    this.phaseBox.fillStyle(PALETTE.WOOD_DARK, 0.88);
    this.phaseBox.fillRect(18, VIEWPORT.HEIGHT - 84, 430, 66);
    this.phaseBox.lineStyle(1, PALETTE.WOOD_BORDER, 0.75);
    this.phaseBox.strokeRect(18, VIEWPORT.HEIGHT - 84, 430, 66);

    this.phaseTitleText = this.add.text(30, VIEWPORT.HEIGHT - 76, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#4de1c1',
    });

    this.phaseBodyText = this.add.text(30, VIEWPORT.HEIGHT - 58, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      color: '#c9be9f',
      wordWrap: { width: 406 },
    });

    this.footerHintText = this.add
      .text(VIEWPORT.WIDTH - 18, VIEWPORT.HEIGHT - 36, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        color: '#c9be9f',
      })
      .setOrigin(1, 0.5);

    this.versionText = this.add
      .text(VIEWPORT.WIDTH - 18, VIEWPORT.HEIGHT - 18, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        color: '#7fa19a',
      })
      .setOrigin(1, 0.5);

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this._refreshTexts()),
      eventBus.on(EVENTS.SETTINGS_CHANGED, () => this._refreshMuteIcon()),
      eventBus.on(EVENTS.SAVE_UPDATED, () => this._refreshTexts()),
      eventBus.on(EVENTS.SAVE_RESET, () => this._refreshTexts()),
    ];

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this._cleanup());
    this._refreshTexts();
  }

  _drawBackdrop() {
    const g = this.add.graphics();
    const w = VIEWPORT.WIDTH;
    const h = VIEWPORT.HEIGHT;

    const skyBands = [
      { y: 0, h: 90, color: 0x101c22 },
      { y: 90, h: 90, color: 0x15272b },
      { y: 180, h: 90, color: 0x1b3332 },
      { y: 270, h: 90, color: 0x24423b },
      { y: 360, h: 180, color: 0x182b27 },
    ];
    for (const band of skyBands) {
      g.fillStyle(band.color, 1);
      g.fillRect(0, band.y, w, band.h);
    }

    g.fillStyle(0x162b2b, 1);
    g.fillTriangle(0, 390, 180, 250, 390, 390);
    g.fillTriangle(260, 390, 510, 225, 760, 390);
    g.fillTriangle(620, 390, 840, 255, w + 40, 390);

    g.fillStyle(0x11221f, 1);
    g.fillRect(0, 390, w, h - 390);
    for (let x = 0; x < w; x += 48) {
      const canopyH = 22 + ((x * 17) % 26);
      g.fillStyle(0x152b26, 1);
      g.fillRect(x, 390 - canopyH, 36, canopyH + 10);
      g.fillStyle(0x1d3b32, 1);
      g.fillRect(x + 6, 390 - canopyH - 8, 24, 12);
    }

    g.fillStyle(PALETTE.DAYA_CYAN, 0.08);
    g.fillCircle(w / 2, 92, 74);
    g.fillStyle(PALETTE.TROPICAL_SUN, 0.06);
    g.fillCircle(w / 2, 92, 46);
  }

  _spawnAmbientMotes() {
    for (let i = 0; i < 22; i += 1) {
      const textureKey = i % 3 === 0 ? 'px_mote_gold' : 'px_mote_daya';
      const x = Phaser.Math.Between(24, VIEWPORT.WIDTH - 24);
      const y = Phaser.Math.Between(40, VIEWPORT.HEIGHT - 40);
      const sprite = this.add.image(x, y, textureKey).setScale(2).setAlpha(0.25);

      this._motes.push({
        sprite,
        speedY: Phaser.Math.FloatBetween(6, 16),
        driftPhase: Phaser.Math.FloatBetween(0, Math.PI * 2),
        baseX: x,
      });
    }
  }

  update(_time, delta) {
    const dt = delta / 1000;
    for (const mote of this._motes) {
      if (!mote.sprite || !mote.sprite.scene) continue;
      mote.driftPhase += dt * 1.4;
      mote.sprite.y -= mote.speedY * dt;
      mote.sprite.x = Math.round(mote.baseX + Math.sin(mote.driftPhase) * 14);
      mote.sprite.alpha = 0.25 + (Math.sin(mote.driftPhase * 1.5) + 1) * 0.3;

      if (mote.sprite.y < -10) {
        mote.sprite.y = VIEWPORT.HEIGHT + 10;
      }
    }
  }

  _refreshTexts() {
    const save = gameState.saveData;

    this.titleText.setText(i18n.t('common.gameTitle'));
    this.subtitleText.setText(i18n.t('common.subtitle'));
    this.taglineText.setText(i18n.t('title.tagline'));

    if (save) {
      const regionName = i18n.t(`regions.${save.world.currentRegionId}`);
      this.saveInfoText.setText(
        i18n.t('title.saveInfoExists', {
          name: save.player.name,
          level: save.player.level,
          region: regionName,
        }),
      );
    } else {
      this.saveInfoText.setText(i18n.t('title.saveInfoEmpty'));
    }

    this.btnContinue.setLabel(i18n.t('title.continueGame')).setDisabled(!save);
    this.btnNewGame.setLabel(i18n.t('title.newGame'));
    this.btnSettings.setLabel(i18n.t('title.settings'));
    this.btnContactUs.setLabel(i18n.t('title.contactUsBtn'));
    this._refreshMuteIcon();

    this.phaseTitleText.setText(i18n.t('title.phaseNoticeTitle'));
    this.phaseBodyText.setText(i18n.t('title.phaseNoticeBody'));
    this.footerHintText.setText(i18n.t('title.footerHint'));
    this.versionText.setText(i18n.t('common.version', { version: GAME_VERSION }));
  }

  _handleContinue() {
    if (this._isTransitioning || gameState.isSettingsOpen || !gameState.hasSave()) return;
    this._isTransitioning = true;

    this.cameras.main.fadeOut(260, 10, 18, 17);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENES.WORLD);
    });
  }

  _handleNewGame() {
    if (this._isTransitioning || gameState.isSettingsOpen) return;
    this._isTransitioning = true;

    this.cameras.main.fadeOut(240, 10, 18, 17);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENES.CHARACTER_CREATE);
    });
  }

  _refreshMuteIcon() {
    if (!this.btnMuteMusic) return;
    const isMuted = (gameState.settings?.bgmVolume ?? 0.7) <= 0.001;
    this.btnMuteMusic
      .setLabel(isMuted ? '🔇' : '🔊')
      .setVariant(isMuted ? 'danger' : 'secondary');
  }

  _toggleMuteMusic() {
    const curVol = gameState.settings?.bgmVolume ?? 0.7;
    if (curVol > 0.001) {
      this._savedBgmVolume = curVol;
      gameState.updateSettings({ bgmVolume: 0 });
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('title.musicMutedToast'),
        duration: 1600,
      });
    } else {
      const restoreVol = this._savedBgmVolume > 0.05 ? this._savedBgmVolume : 0.7;
      gameState.updateSettings({ bgmVolume: restoreVol });
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('title.musicUnmutedToast'),
        duration: 1600,
      });
    }
    this._refreshMuteIcon();
  }

  _handleContactUs() {
    const email = 'raihanpati0106@gmail.com';
    const subject = encodeURIComponent('Saran & Masukan — SANISKARA');
    const body = encodeURIComponent('Halo pengembang SANISKARA,\n\nSaran / masukan saya:\n');
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${subject}&body=${body}`;

    if (typeof window !== 'undefined') {
      const popup = window.open(gmailUrl, '_blank', 'noopener,noreferrer');
      if (!popup) {
        window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
      }
    }

    eventBus.emit(EVENTS.UI_TOAST, {
      message: i18n.t('title.contactToast'),
      duration: 2400,
    });
  }

  _cleanup() {
    for (const unsub of this._unsubs) {
      unsub();
    }
    this._unsubs = [];
    this._motes = [];
  }
}
