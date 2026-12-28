import Phaser from 'phaser';
import { DIRECTIONS, EVENTS, PALETTE, SCENES, VIEWPORT } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { gameState } from '../core/GameState.js';
import { i18n } from '../core/LocalizationManager.js';
import {
  HAIR_COLORS,
  HAIR_STYLES,
  RANDOM_NUSANTARA_NAMES,
  SKIN_TONES,
  STARTER_OUTFITS,
} from '../data/characterCustomization.js';
import { LayeredSprite } from '../entities/player/LayeredSprite.js';
import { PixelButton } from '../ui/components/PixelButton.js';

const PREVIEW_DIRECTIONS = [
  DIRECTIONS.DOWN,
  DIRECTIONS.LEFT,
  DIRECTIONS.UP,
  DIRECTIONS.RIGHT,
];

/**
 * CharacterCreateScene: kustomisasi karakter layered pixel-art (nama, warna kulit,
 * gaya & warna rambut, pakaian awal Nusantara) sebelum memulai petualangan di Desa Awal.
 */
export class CharacterCreateScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.CHARACTER_CREATE });
    this._unsubs = [];
    this._keyHandler = null;
  }

  create() {
    gameState.setActiveScene(SCENES.CHARACTER_CREATE);
    this.cameras.main.fadeIn(260, 10, 18, 17);

    this.state = {
      name: i18n.t('defaults.playerName'),
      skinIdx: 0,
      hairStyleIdx: 0,
      hairColorIdx: 0,
      outfitIdx: 0,
      dirIdx: 0,
      isWalking: true,
    };

    this._drawBackground();
    this._buildHeader();
    this._buildPreviewPanel();
    this._buildCustomizationPanel();
    this._buildFooterActions();
    this._bindKeyboardTyping();

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this._refreshUI()),
    ];

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this._cleanup());
    this._refreshUI();
  }

  _drawBackground() {
    const g = this.add.graphics();
    g.fillStyle(PALETTE.BG_NIGHT, 1);
    g.fillRect(0, 0, VIEWPORT.WIDTH, VIEWPORT.HEIGHT);

    // Panel kiri (Preview)
    g.fillStyle(PALETTE.WOOD_DARK, 1);
    g.fillRect(46, 86, 300, 366);
    g.lineStyle(2, PALETTE.WOOD_BORDER, 1);
    g.strokeRect(46, 86, 300, 366);

    // Panggung pratinjau karakter bernuansa desa tropis
    g.fillStyle(0x162b27, 1);
    g.fillRect(66, 128, 260, 210);
    g.lineStyle(1, PALETTE.DAYA_CYAN, 0.45);
    g.strokeRect(66, 128, 260, 210);
    g.fillStyle(PALETTE.DAYA_CYAN, 0.1);
    g.fillCircle(196, 240, 56);
    g.fillStyle(0x2d5e43, 0.85);
    g.fillEllipse(196, 286, 132, 34);

    // Panel kanan (Kontrol Kustomisasi)
    g.fillStyle(PALETTE.WOOD_DARK, 1);
    g.fillRect(368, 86, 546, 366);
    g.lineStyle(2, PALETTE.WOOD_BORDER, 1);
    g.strokeRect(368, 86, 546, 366);

    // Kotak input nama
    g.fillStyle(0x13201e, 1);
    g.fillRect(394, 126, 342, 34);
    g.lineStyle(2, PALETTE.DAYA_CYAN, 0.85);
    g.strokeRect(394, 126, 342, 34);
  }

  _buildHeader() {
    const cx = VIEWPORT.WIDTH / 2;
    this.titleText = this.add
      .text(cx, 32, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    this.subtitleText = this.add
      .text(cx, 62, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: '#c9be9f',
      })
      .setOrigin(0.5);
  }

  _buildPreviewPanel() {
    const px = 196;

    this.previewTitle = this.add
      .text(px, 108, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    this.previewSprite = new LayeredSprite(this, px, 278, this._getCurrentAppearance());
    this.previewSprite.setScale(5);

    this.previewDirText = this.add
      .text(px, 322, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        color: '#4de1c1',
      })
      .setOrigin(0.5);

    this.btnRotateLeft = new PixelButton(this, {
      x: 128,
      y: 368,
      width: 118,
      height: 32,
      label: '',
      fontSize: '12px',
      onClick: () => {
        this.state.dirIdx =
          (this.state.dirIdx - 1 + PREVIEW_DIRECTIONS.length) % PREVIEW_DIRECTIONS.length;
        this._refreshPreview();
      },
    });

    this.btnRotateRight = new PixelButton(this, {
      x: 264,
      y: 368,
      width: 118,
      height: 32,
      label: '',
      fontSize: '12px',
      onClick: () => {
        this.state.dirIdx = (this.state.dirIdx + 1) % PREVIEW_DIRECTIONS.length;
        this._refreshPreview();
      },
    });

    this.btnToggleMotion = new PixelButton(this, {
      x: px,
      y: 414,
      width: 254,
      height: 32,
      label: '',
      fontSize: '12px',
      variant: 'primary',
      onClick: () => {
        this.state.isWalking = !this.state.isWalking;
        this._refreshPreview();
      },
    });
  }

  _buildCustomizationPanel() {
    const leftX = 394;

    this.nameLabel = this.add.text(leftX, 104, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#f3ead3',
    });

    this.nameValueText = this.add
      .text(leftX + 12, 143, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0, 0.5);

    this.btnRandomName = new PixelButton(this, {
      x: 816,
      y: 143,
      width: 144,
      height: 34,
      label: '',
      fontSize: '12px',
      onClick: () => {
        const pool = RANDOM_NUSANTARA_NAMES.filter((n) => n !== this.state.name);
        this.state.name = pool[Math.floor(Math.random() * pool.length)] || 'Raka';
        this._refreshUI();
      },
    });

    this.nameHintText = this.add.text(leftX, 166, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      color: '#9db3ae',
    });

    this.selectors = [
      this._createSelectorRow({
        y: 218,
        labelKey: 'characterCreate.skinToneLabel',
        getList: () => SKIN_TONES,
        getIndex: () => this.state.skinIdx,
        setIndex: (v) => {
          this.state.skinIdx = v;
        },
        getSwatch: (item) => item.base,
      }),
      this._createSelectorRow({
        y: 274,
        labelKey: 'characterCreate.hairStyleLabel',
        getList: () => HAIR_STYLES,
        getIndex: () => this.state.hairStyleIdx,
        setIndex: (v) => {
          this.state.hairStyleIdx = v;
        },
        getSwatch: () => HAIR_COLORS[this.state.hairColorIdx].base,
      }),
      this._createSelectorRow({
        y: 330,
        labelKey: 'characterCreate.hairColorLabel',
        getList: () => HAIR_COLORS,
        getIndex: () => this.state.hairColorIdx,
        setIndex: (v) => {
          this.state.hairColorIdx = v;
        },
        getSwatch: (item) => item.base,
      }),
      this._createSelectorRow({
        y: 386,
        labelKey: 'characterCreate.outfitLabel',
        getList: () => STARTER_OUTFITS,
        getIndex: () => this.state.outfitIdx,
        setIndex: (v) => {
          this.state.outfitIdx = v;
        },
        getSwatch: (item) => item.tunic,
      }),
    ];
  }

  _createSelectorRow({ y, labelKey, getList, getIndex, setIndex, getSwatch }) {
    const label = this.add.text(394, y - 22, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f3ead3',
    });

    const box = this.add.graphics();
    box.fillStyle(0x162422, 1);
    box.fillRect(442, y - 4, 398, 30);
    box.lineStyle(1, PALETTE.WOOD_BORDER, 0.7);
    box.strokeRect(442, y - 4, 398, 30);

    const swatch = this.add.rectangle(462, y + 11, 16, 16, 0xffffff).setStrokeStyle(1, 0x0a1211);

    const valueText = this.add
      .text(482, y + 11, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        color: '#f3ead3',
      })
      .setOrigin(0, 0.5);

    const countText = this.add
      .text(830, y + 11, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        color: '#9db3ae',
      })
      .setOrigin(1, 0.5);

    const btnPrev = new PixelButton(this, {
      x: 414,
      y: y + 11,
      width: 40,
      height: 30,
      label: '◀',
      fontSize: '13px',
      onClick: () => {
        const list = getList();
        setIndex((getIndex() - 1 + list.length) % list.length);
        this._refreshUI();
      },
    });

    const btnNext = new PixelButton(this, {
      x: 868,
      y: y + 11,
      width: 40,
      height: 30,
      label: '▶',
      fontSize: '13px',
      onClick: () => {
        const list = getList();
        setIndex((getIndex() + 1) % list.length);
        this._refreshUI();
      },
    });

    return {
      labelKey,
      label,
      swatch,
      valueText,
      countText,
      btnPrev,
      btnNext,
      getList,
      getIndex,
      getSwatch,
    };
  }

  _buildFooterActions() {
    this.btnBack = new PixelButton(this, {
      x: 196,
      y: 492,
      width: 240,
      height: 40,
      label: '',
      variant: 'secondary',
      onClick: () => {
        if (gameState.isSettingsOpen) return;
        this.cameras.main.fadeOut(220, 10, 18, 17);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
          this.scene.start(SCENES.TITLE);
        });
      },
    });

    this.btnStart = new PixelButton(this, {
      x: 734,
      y: 492,
      width: 310,
      height: 40,
      label: '',
      variant: 'primary',
      onClick: () => this._handleStartJourney(),
    });
  }

  _bindKeyboardTyping() {
    this._keyHandler = (event) => {
      if (gameState.isSettingsOpen) return;

      if (event.key === 'Backspace') {
        this.state.name = this.state.name.slice(0, -1);
        this._refreshUI();
        return;
      }
      if (event.key === 'Enter') {
        this._handleStartJourney();
        return;
      }
      if (event.key.length === 1 && /^[a-zA-Z0-9 '\-]$/.test(event.key)) {
        if (this.state.name.length < 14) {
          this.state.name += event.key;
          this._refreshUI();
        }
      }
    };

    this.input.keyboard.on('keydown', this._keyHandler);
  }

  _getCurrentAppearance() {
    return {
      skinTone: SKIN_TONES[this.state.skinIdx].id,
      hairStyle: HAIR_STYLES[this.state.hairStyleIdx].id,
      hairColor: HAIR_COLORS[this.state.hairColorIdx].id,
      outfit: STARTER_OUTFITS[this.state.outfitIdx].id,
    };
  }

  _refreshPreview() {
    const dir = PREVIEW_DIRECTIONS[this.state.dirIdx];
    this.previewSprite.setAppearance(this._getCurrentAppearance());
    this.previewSprite.playState(dir, this.state.isWalking, true);

    this.previewDirText.setText(i18n.t(`characterCreate.directions.${dir}`));
    this.btnToggleMotion.setLabel(
      this.state.isWalking
        ? i18n.t('characterCreate.toggleMotionWalk')
        : i18n.t('characterCreate.toggleMotionIdle'),
    );
  }

  _refreshUI() {
    this.titleText.setText(i18n.t('characterCreate.title'));
    this.subtitleText.setText(i18n.t('characterCreate.subtitle'));
    this.previewTitle.setText(i18n.t('characterCreate.previewTitle'));

    this.nameLabel.setText(i18n.t('characterCreate.nameLabel'));
    this.nameValueText.setText(`${this.state.name}_`);
    this.nameHintText.setText(i18n.t('characterCreate.nameHint'));
    this.btnRandomName.setLabel(i18n.t('characterCreate.randomName'));

    this.btnRotateLeft.setLabel(i18n.t('characterCreate.rotateLeft'));
    this.btnRotateRight.setLabel(i18n.t('characterCreate.rotateRight'));
    this.btnBack.setLabel(i18n.t('characterCreate.backToTitle'));
    this.btnStart.setLabel(i18n.t('characterCreate.startJourney'));

    for (const row of this.selectors) {
      const list = row.getList();
      const idx = row.getIndex();
      const item = list[idx];
      row.label.setText(i18n.t(row.labelKey));
      row.valueText.setText(i18n.t(item.labelKey));
      row.countText.setText(`${idx + 1}/${list.length}`);
      const hexStr = row.getSwatch(item);
      row.swatch.setFillStyle(Phaser.Display.Color.HexStringToColor(hexStr).color);
    }

    this._refreshPreview();
  }

  _handleStartJourney() {
    if (this._isStarting || gameState.isSettingsOpen) return;
    const trimmed = this.state.name.trim();
    if (trimmed.length < 2) {
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('characterCreate.nameRequired'),
        tone: 'danger',
      });
      return;
    }

    this._isStarting = true;
    const appearance = this._getCurrentAppearance();
    gameState.createNewProfile({
      name: trimmed,
      ...appearance,
    });

    this.cameras.main.fadeOut(280, 10, 18, 17);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENES.PROLOGUE);
    });
  }

  _cleanup() {
    for (const unsub of this._unsubs) {
      unsub();
    }
    this._unsubs = [];

    if (this._keyHandler && this.input?.keyboard) {
      this.input.keyboard.off('keydown', this._keyHandler);
      this._keyHandler = null;
    }
    if (this.previewSprite) {
      this.previewSprite.destroy();
      this.previewSprite = null;
    }
  }
}
