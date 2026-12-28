import { EVENTS, LANGUAGES, PALETTE, SCENES, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { saveManager } from '../../core/SaveManager.js';
import { timeManager } from '../../core/TimeManager.js';
import { PixelButton } from '../components/PixelButton.js';

/**
 * Panel Pengaturan (SettingsUI) di dalam UIScene:
 * - Ganti bahasa Indonesia (default) / English secara real-time
 * - Pengaturan volume BGM & SFX tersimpan di LocalStorage
 * - Manajemen data simpanan (Export JSON, Import JSON, Reset) & tombol Kembali ke Layar Judul
 */
export class SettingsUI {
  /**
   * @param {Phaser.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this._awaitingResetConfirm = false;

    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const panelW = 540;
    const panelH = 440;

    this.root = scene.add.container(0, 0).setDepth(200).setVisible(false);

    this.backdrop = scene.add
      .rectangle(cx, cy, VIEWPORT.WIDTH, VIEWPORT.HEIGHT, 0x060c0b, 0.72)
      .setInteractive();

    this.panelBg = scene.add.graphics();
    this._drawPanelFrame(cx, cy, panelW, panelH);

    this.titleText = scene.add
      .text(cx, cy - panelH / 2 + 28, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    const leftX = cx - panelW / 2 + 28;
    const rightX = cx + panelW / 2 - 28;

    // --- Bahasa ---
    this.langLabel = scene.add.text(leftX, cy - 150, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#f3ead3',
    });

    this.langDesc = scene.add.text(leftX, cy - 130, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#c9be9f',
      wordWrap: { width: panelW - 56 },
    });

    this.btnLangId = new PixelButton(scene, {
      x: cx - 115,
      y: cy - 92,
      width: 215,
      height: 34,
      label: 'Bahasa Indonesia (ID)',
      fontSize: '13px',
      onClick: () => gameState.setLanguage(LANGUAGES.ID),
    });

    this.btnLangEn = new PixelButton(scene, {
      x: cx + 115,
      y: cy - 92,
      width: 215,
      height: 34,
      label: 'English (EN)',
      fontSize: '13px',
      onClick: () => gameState.setLanguage(LANGUAGES.EN),
    });

    // --- Audio ---
    this.bgmLabel = scene.add.text(leftX, cy - 52, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '13px',
      color: '#f3ead3',
    });
    this.bgmValueText = scene.add
      .text(rightX - 88, cy - 52, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#4de1c1',
      })
      .setOrigin(1, 0);

    this.btnBgmDown = new PixelButton(scene, {
      x: rightX - 62,
      y: cy - 45,
      width: 34,
      height: 26,
      label: '-',
      fontSize: '15px',
      onClick: () => this._stepVolume('bgmVolume', -0.1),
    });
    this.btnBgmUp = new PixelButton(scene, {
      x: rightX - 20,
      y: cy - 45,
      width: 34,
      height: 26,
      label: '+',
      fontSize: '15px',
      onClick: () => this._stepVolume('bgmVolume', 0.1),
    });

    this.sfxLabel = scene.add.text(leftX, cy - 10, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '13px',
      color: '#f3ead3',
    });
    this.sfxValueText = scene.add
      .text(rightX - 88, cy - 10, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#4de1c1',
      })
      .setOrigin(1, 0);

    this.btnSfxDown = new PixelButton(scene, {
      x: rightX - 62,
      y: cy - 3,
      width: 34,
      height: 26,
      label: '-',
      fontSize: '15px',
      onClick: () => this._stepVolume('sfxVolume', -0.1),
    });
    this.btnSfxUp = new PixelButton(scene, {
      x: rightX - 20,
      y: cy - 3,
      width: 34,
      height: 26,
      label: '+',
      fontSize: '15px',
      onClick: () => this._stepVolume('sfxVolume', 0.1),
    });

    // --- Save Data ---
    this.saveSectionLabel = scene.add.text(leftX, cy + 34, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#f3ead3',
    });

    this.saveStatusText = scene.add.text(leftX, cy + 54, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#c9be9f',
    });

    this.btnExport = new PixelButton(scene, {
      x: cx - 120,
      y: cy + 92,
      width: 225,
      height: 32,
      label: '',
      fontSize: '12px',
      onClick: () => this._handleExport(),
    });

    this.btnImport = new PixelButton(scene, {
      x: cx + 120,
      y: cy + 92,
      width: 225,
      height: 32,
      label: '',
      fontSize: '12px',
      onClick: () => this._handleImport(),
    });

    this.btnReset = new PixelButton(scene, {
      x: cx - 120,
      y: cy + 134,
      width: 225,
      height: 32,
      label: '',
      fontSize: '12px',
      variant: 'danger',
      onClick: () => this._handleReset(),
    });

    this.btnReturnTitle = new PixelButton(scene, {
      x: cx + 120,
      y: cy + 134,
      width: 225,
      height: 32,
      label: '',
      fontSize: '12px',
      variant: 'secondary',
      onClick: () => {
        this.close();
        eventBus.emit(EVENTS.RETURN_TO_TITLE, {});
      },
    });

    this.btnClose = new PixelButton(scene, {
      x: cx,
      y: cy + 182,
      width: 260,
      height: 34,
      label: '',
      fontSize: '13px',
      variant: 'primary',
      onClick: () => this.close(),
    });

    this.root.add([
      this.backdrop,
      this.panelBg,
      this.titleText,
      this.langLabel,
      this.langDesc,
      this.btnLangId.container,
      this.btnLangEn.container,
      this.bgmLabel,
      this.bgmValueText,
      this.btnBgmDown.container,
      this.btnBgmUp.container,
      this.sfxLabel,
      this.sfxValueText,
      this.btnSfxDown.container,
      this.btnSfxUp.container,
      this.saveSectionLabel,
      this.saveStatusText,
      this.btnExport.container,
      this.btnImport.container,
      this.btnReset.container,
      this.btnReturnTitle.container,
      this.btnClose.container,
    ]);

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.SETTINGS_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.SAVE_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.SAVE_RESET, () => this.refresh()),
      eventBus.on(EVENTS.SCENE_CHANGED, () => this.refresh()),
    ];

    this.refresh();
  }

  _drawPanelFrame(cx, cy, w, h) {
    const x = cx - w / 2;
    const y = cy - h / 2;
    this.panelBg.clear();
    this.panelBg.fillStyle(0x091110, 0.95);
    this.panelBg.fillRect(x + 4, y + 4, w, h);
    this.panelBg.fillStyle(PALETTE.WOOD_DARK, 1);
    this.panelBg.fillRect(x, y, w, h);
    this.panelBg.lineStyle(3, PALETTE.WOOD_BORDER, 1);
    this.panelBg.strokeRect(x + 1, y + 1, w - 2, h - 2);
    this.panelBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.45);
    this.panelBg.lineBetween(x + 20, y + 52, x + w - 20, y + 52);
    this.panelBg.lineBetween(x + 20, cy + 22, x + w - 20, cy + 22);
  }

  open() {
    this.isOpen = true;
    this._awaitingResetConfirm = false;
    gameState.isSettingsOpen = true;
    this.refresh();
    this.root.setVisible(true);
  }

  close() {
    this.isOpen = false;
    this._awaitingResetConfirm = false;
    gameState.isSettingsOpen = false;
    this.root.setVisible(false);
    eventBus.emit(EVENTS.UI_CLOSE_SETTINGS, {});
  }

  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  refresh() {
    const lang = i18n.getLanguage();
    const { bgmVolume, sfxVolume } = gameState.settings;
    const save = gameState.saveData;
    const inWorld =
      gameState.activeSceneKey === SCENES.WORLD ||
      gameState.activeSceneKey === SCENES.DUNGEON ||
      gameState.activeSceneKey === SCENES.HOME;

    this.titleText.setText(i18n.t('settings.title'));
    this.langLabel.setText(i18n.t('settings.languageLabel'));
    this.langDesc.setText(i18n.t('settings.languageDesc'));

    this.btnLangId.setVariant(lang === LANGUAGES.ID ? 'primary' : 'secondary');
    this.btnLangEn.setVariant(lang === LANGUAGES.EN ? 'primary' : 'secondary');

    this.bgmLabel.setText(i18n.t('settings.bgmVolume'));
    this.bgmValueText.setText(`${Math.round(bgmVolume * 100)}%`);
    this.sfxLabel.setText(i18n.t('settings.sfxVolume'));
    this.sfxValueText.setText(`${Math.round(sfxVolume * 100)}%`);

    this.saveSectionLabel.setText(i18n.t('settings.saveSection'));
    if (save) {
      const localeCode = lang === LANGUAGES.ID ? 'id-ID' : 'en-US';
      this.saveStatusText.setText(
        i18n.t('settings.saveStatusExists', {
          time: timeManager.formatTimestamp(save.updatedAt, localeCode),
        }),
      );
    } else {
      this.saveStatusText.setText(i18n.t('settings.saveStatusEmpty'));
    }

    this.btnExport.setLabel(i18n.t('settings.exportSave')).setDisabled(!save);
    this.btnImport.setLabel(i18n.t('settings.importSave'));
    this.btnReset
      .setLabel(
        this._awaitingResetConfirm
          ? i18n.t('settings.resetConfirm')
          : i18n.t('settings.resetSave'),
      )
      .setDisabled(!save);
    this.btnReturnTitle.setLabel(i18n.t('settings.returnToTitle')).setDisabled(!inWorld);
    this.btnClose.setLabel(i18n.t('common.close'));
  }

  _stepVolume(key, delta) {
    const current = gameState.settings[key] ?? 0.7;
    const next = Math.min(1, Math.max(0, Math.round((current + delta) * 10) / 10));
    gameState.updateAudio({ [key]: next });
    if (key === 'sfxVolume' && next > 0) {
      eventBus.emit(EVENTS.SFX_PLAY, { type: 'chime' });
    }
  }

  _handleExport() {
    const json = saveManager.exportJSON();
    if (!json) return;

    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(json)
        .then(() => {
          eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('settings.exportSuccess') });
        })
        .catch(() => {
          if (typeof window !== 'undefined' && window.prompt) {
            window.prompt(i18n.t('settings.exportSave'), json);
          }
          eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('settings.exportFallback') });
        });
    } else if (typeof window !== 'undefined' && window.prompt) {
      window.prompt(i18n.t('settings.exportSave'), json);
      eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('settings.exportFallback') });
    }
  }

  _handleImport() {
    if (typeof window === 'undefined' || !window.prompt) return;
    const input = window.prompt(i18n.t('settings.importPrompt'));
    if (input === null) return;

    const result = saveManager.importJSON(input);
    if (result.ok) {
      this._awaitingResetConfirm = false;
      eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('settings.importSuccess') });
    } else {
      eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('settings.importError'), tone: 'danger' });
    }
  }

  _handleReset() {
    if (!gameState.hasSave()) return;
    if (!this._awaitingResetConfirm) {
      this._awaitingResetConfirm = true;
      this.refresh();
      return;
    }
    this._awaitingResetConfirm = false;
    saveManager.resetSave();
    eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('settings.resetSuccess') });
  }

  destroy() {
    for (const unsub of this._unsubs) {
      unsub();
    }
    this._unsubs = [];
    if (this.root && this.root.scene) {
      this.root.destroy(true);
    }
  }
}
