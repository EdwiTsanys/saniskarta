import Phaser from 'phaser';
import { DIRECTIONS, EVENTS, PALETTE, SCENES, VIEWPORT } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { gameState } from '../core/GameState.js';
import { i18n } from '../core/LocalizationManager.js';
import { LayeredSprite } from '../entities/player/LayeredSprite.js';
import { PixelButton } from '../ui/components/PixelButton.js';

const SLIDES = [
  { id: 'slide1', theme: 'ancient_spring', layout: 'bottom', accent: '#4de1c1' },
  { id: 'slide2', theme: 'fracture_noda', layout: 'left', accent: '#c594ff' },
  { id: 'slide3', theme: 'seal_prasasti', layout: 'bottom', accent: '#f4c96b' },
  { id: 'slide4', theme: 'silent_bende', layout: 'right', accent: '#e6b86a' },
  { id: 'slide5', theme: 'dawn_desa', layout: 'top', accent: '#9be063' },
];

/**
 * PrologueScene (Edisi Sinematik Dinamis):
 * - 5 adegan latar pixel-art beranimasi (riak cahaya, kilat Noda, pendar prasasti,
 *   kabut malam bergeser, matahari terbit + karakter pemain berjalan ke Desa Awal)
 * - Komposisi teks asimetris bergantian (bawah, kiri, bawah, kanan, atas-fajar) tanpa kotak kaku di tengah
 * - Transisi fade halus, indikator titik progres, dan jeda anti-double-tap untuk perangkat HP.
 */
export class PrologueScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.PROLOGUE });
    this.slideIndex = 0;
    this.fullBody = '';
    this.revealedChars = 0;
    this.typeAccumMs = 0;
    this.isTyping = false;
    this._transitioning = false;
    this._inputGuardMs = 0;
    this._animTime = 0;
    this._motes = [];
    this._unsubs = [];
    this._heroPreview = null;
  }

  create() {
    this.slideIndex = 0;
    this._transitioning = false;
    this._inputGuardMs = 480;
    this._animTime = 0;
    this._motes = [];
    this._heroPreview = null;

    gameState.setActiveScene(SCENES.PROLOGUE);
    this.cameras.main.setBackgroundColor(0x080f0e);

    const w = VIEWPORT.WIDTH;
    const h = VIEWPORT.HEIGHT;

    // Layer latar & efek animasi dinamis per frame
    this.bgStaticG = this.add.graphics().setDepth(1);
    this.bgAnimG = this.add.graphics().setDepth(3);
    this._spawnMotes();

    // Siluet / sprite karakter pemain (hanya tampil di slide penutup Fajar Desa Awal)
    const appearance = gameState.saveData?.player?.appearance || {};
    this._heroPreview = new LayeredSprite(this, w / 2, 438, appearance, {
      showWeapon: true,
      weaponType: 'sword',
    });
    this._heroPreview.container.setScale(2.6).setDepth(6).setVisible(false);
    this._heroPreview.playState(DIRECTIONS.UP, true, true);

    // Letterbox sinematik tipis atas & bawah
    const cine = this.add.graphics().setDepth(10);
    cine.fillStyle(0x050909, 0.94);
    cine.fillRect(0, 0, w, 40);
    cine.fillRect(0, h - 54, w, 54);
    cine.lineStyle(1, PALETTE.WOOD_BORDER, 0.45);
    cine.lineBetween(0, 40, w, 40);
    cine.lineBetween(0, h - 54, w, h - 54);

    // Container teks narasi (posisi & gradient lembut berubah per slide!)
    this.textContainer = this.add.container(0, 0).setDepth(20);
    this.textBackdropG = this.add.graphics();
    this.accentBarG = this.add.graphics();

    this.slideTitle = this.add.text(0, 0, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.slideBody = this.add.text(0, 0, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '13px',
      color: '#f3ead3',
      lineSpacing: 7,
    });

    this.textContainer.add([this.textBackdropG, this.accentBarG, this.slideTitle, this.slideBody]);

    // Header minimalis kiri atas
    this.headerLabel = this.add
      .text(20, 20, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#a8bfb9',
      })
      .setOrigin(0, 0.5)
      .setDepth(22);

    // 5 Titik progres sinematik di bar bawah kiri
    this.dotsG = this.add.graphics().setDepth(22);

    this.tapHint = this.add
      .text(w / 2, h - 27, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#8fd14f',
      })
      .setOrigin(0.5)
      .setDepth(22);

    // Zona sentuh lebar (tidak menutupi tombol bawah)
    this.tapZone = this.add
      .rectangle(w / 2, h / 2 - 8, w, h - 104, 0x000000, 0)
      .setDepth(18)
      .setInteractive({ useHandCursor: true });
    this.tapZone.on('pointerdown', () => this._advanceOrReveal());

    // Tombol Lanjut & Lewati di bar bawah kanan
    this.btnNext = new PixelButton(this, {
      x: w - 224,
      y: h - 27,
      width: 156,
      height: 30,
      label: '',
      fontSize: '11px',
      variant: 'primary',
      onClick: () => this._advanceOrReveal(),
    });
    this.btnNext.container.setDepth(26);

    this.btnSkip = new PixelButton(this, {
      x: w - 76,
      y: h - 27,
      width: 120,
      height: 28,
      label: '',
      fontSize: '10px',
      variant: 'secondary',
      onClick: () => this._finishPrologue(),
    });
    this.btnSkip.container.setDepth(26);

    this._onKeyDown = (ev) => {
      if (gameState.isSettingsOpen) return;
      if (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'KeyE') {
        ev.preventDefault();
        this._advanceOrReveal();
      }
    };
    this.input.keyboard.on('keydown', this._onKeyDown);

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this._renderCurrentSlide(true)),
    ];

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this._cleanup());

    this._renderCurrentSlide(false);
    this.cameras.main.fadeIn(420, 6, 10, 10);
  }

  _spawnMotes() {
    for (let i = 0; i < 26; i += 1) {
      const x = Phaser.Math.Between(24, VIEWPORT.WIDTH - 24);
      const y = Phaser.Math.Between(48, VIEWPORT.HEIGHT - 64);
      const sp = this.add
        .image(x, y, i % 2 === 0 ? 'px_mote_daya' : 'px_mote_gold')
        .setScale(2)
        .setAlpha(0.32)
        .setDepth(5);
      this._motes.push({
        sp,
        baseX: x,
        speedY: Phaser.Math.FloatBetween(7, 18),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }
  }

  _drawSlideStatic(theme) {
    const g = this.bgStaticG;
    const w = VIEWPORT.WIDTH;
    const h = VIEWPORT.HEIGHT;
    g.clear();

    if (theme === 'ancient_spring') {
      // Mata Air Zaman Silam (lembah rimba purba & Sendang Daya di tengah-atas)
      g.fillStyle(0x0e2029, 1);
      g.fillRect(0, 40, w, 140);
      g.fillStyle(0x16363b, 1);
      g.fillRect(0, 180, w, 110);
      g.fillStyle(0x112b24, 1);
      g.fillRect(0, 290, w, h - 344);

      // Pegunungan berlapis & kanopi rimba
      g.fillStyle(0x132e31, 1);
      g.fillTriangle(-40, 310, 200, 110, 440, 310);
      g.fillTriangle(420, 310, 720, 95, w + 60, 310);
      g.fillStyle(0x193f32, 1);
      for (let tx = 0; tx < w; tx += 52) {
        if (tx > 270 && tx < 650) continue;
        const th = 36 + ((tx * 11) % 34);
        g.fillRect(tx, 305 - th, 40, th + 20);
      }

      // Kolam Sendang Daya di tengah
      g.fillStyle(0x1f6e80, 0.95);
      g.fillEllipse(w / 2, 296, 420, 88);
      g.fillStyle(0x2ea8b5, 0.75);
      g.fillEllipse(w / 2, 294, 260, 46);
    } else if (theme === 'fracture_noda') {
      // Retaknya Keseimbangan (fokus ilustrasi di kanan, teks mengalir di kiri!)
      g.fillStyle(0x190e21, 1);
      g.fillRect(0, 40, w, 175);
      g.fillStyle(0x2b1533, 1);
      g.fillRect(0, 215, w, 115);
      g.fillStyle(0x140f19, 1);
      g.fillRect(0, 330, w, h - 384);

      // Siluet gunung & altar batu retak di sisi kanan (x ~ 680)
      const ax = 685;
      g.fillStyle(0x24172e, 1);
      g.fillTriangle(380, 355, 690, 105, w + 40, 355);
      g.fillStyle(0x3b3145, 1);
      g.fillRect(ax - 120, 326, 240, 90);
      g.fillStyle(0x282130, 1);
      g.fillRect(ax - 95, 342, 190, 62);
    } else if (theme === 'seal_prasasti') {
      // Segel Prasasti & Gua Tirta Purba di bagian tengah-atas
      g.fillStyle(0x101a21, 1);
      g.fillRect(0, 40, w, 200);
      g.fillStyle(0x16252b, 1);
      g.fillRect(0, 240, w, h - 294);

      // Tebing & Mulut Gua Batu
      g.fillStyle(0x293338, 1);
      g.fillTriangle(140, 360, w / 2, 68, w - 140, 360);
      g.fillStyle(0x090f12, 1);
      g.fillEllipse(w / 2, 286, 210, 170);

      // 3 Pilar Batu Prasasti
      for (const sx of [w / 2 - 205, w / 2, w / 2 + 205]) {
        g.fillStyle(0x4a575c, 1);
        g.fillRect(sx - 18, 200, 36, 134);
        g.fillStyle(0x5e6d73, 1);
        g.fillRect(sx - 14, 204, 28, 12);
      }
    } else if (theme === 'silent_bende') {
      // Malam Berkabut Desa Awal & Genta Bende (fokus pendopo di kiri, teks di kanan!)
      g.fillStyle(0x0b1621, 1);
      g.fillRect(0, 40, w, 210);
      g.fillStyle(0x122229, 1);
      g.fillRect(0, 250, w, h - 304);

      // Bulan sabit & bintang
      g.fillStyle(0xf3ead3, 0.88);
      g.fillCircle(170, 108, 26);
      g.fillStyle(0x0b1621, 1);
      g.fillCircle(181, 102, 23);

      // Siluet hutan utara
      g.fillStyle(0x0e1f1a, 1);
      for (let tx = 0; tx < w; tx += 40) {
        const th = 42 + ((tx * 17) % 44);
        g.fillRect(tx, 305 - th, 32, th + 20);
      }

      // Pendopo Desa di sisi kiri (x ~ 240)
      g.fillStyle(0x362015, 1);
      g.fillTriangle(86, 304, 236, 216, 386, 304);
      g.fillRect(120, 304, 16, 145);
      g.fillRect(336, 304, 16, 145);
      g.fillStyle(0x4a2d1c, 1);
      g.fillRect(104, 434, 264, 18);
    } else {
      // Fajar Cerah di Desa Awal (teks di langit atas, matahari terbit & karakter melangkah di bawah!)
      g.fillStyle(0x1e4457, 1);
      g.fillRect(0, 40, w, 120);
      g.fillStyle(0x3f7173, 1);
      g.fillRect(0, 160, w, 90);
      g.fillStyle(0xe3a55b, 0.58);
      g.fillRect(0, 240, w, 86);
      g.fillStyle(0x2d6138, 1);
      g.fillRect(0, 326, w, h - 380);

      // Pegunungan & rumah kayu Desa Awal
      g.fillStyle(0x1e4735, 1);
      g.fillTriangle(-20, 336, 200, 206, 420, 336);
      g.fillTriangle(520, 336, 750, 198, w + 40, 336);

      // Jalan setapak menuju desa
      g.fillStyle(0x9e7850, 1);
      g.fillTriangle(w / 2 - 22, 326, w / 2 + 22, 326, w / 2 + 128, h - 54);
      g.fillTriangle(w / 2 - 22, 326, w / 2 - 128, h - 54, w / 2 + 128, h - 54);

      // Rumah kayu di kiri & pohon di kanan
      g.fillStyle(0x5c361e, 1);
      g.fillRect(118, 324, 96, 62);
      g.fillTriangle(104, 328, 166, 286, 228, 328);
      g.fillStyle(PALETTE.TROPICAL_SUN, 0.92);
      g.fillRect(154, 348, 22, 18);
    }
  }

  _drawSlideAnimation(theme, t) {
    const g = this.bgAnimG;
    const w = VIEWPORT.WIDTH;
    g.clear();

    if (theme === 'ancient_spring') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
      // Pilar cahaya & riak air yang berdenyut hidup
      g.fillStyle(PALETTE.DAYA_CYAN, 0.12 + pulse * 0.1);
      g.fillCircle(w / 2, 280, 130 + pulse * 24);
      g.fillStyle(0xd8fff6, 0.16 + pulse * 0.08);
      g.fillRect(w / 2 - 16, 44, 32, 246);
      const rWave = ((t * 50) % 140) + 40;
      g.lineStyle(2, PALETTE.DAYA_CYAN, Math.max(0.05, 0.65 - rWave / 230));
      g.strokeEllipse(w / 2, 294, rWave * 2, rWave * 0.42);
    } else if (theme === 'fracture_noda') {
      const ax = 685;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
      const flash = Math.sin(t * 9.5) > 0.92 ? 0.35 : 0;
      g.fillStyle(0x8b4bc9, 0.16 + pulse * 0.14 + flash);
      g.fillCircle(ax, 235, 165 + pulse * 18);
      // Celah Noda berdenyut
      g.fillStyle(0x8b4bc9, 0.95);
      g.fillRect(ax - 7, 110, 14, 270);
      g.fillStyle(0xefd9ff, 0.75 + flash);
      g.fillRect(ax - 3, 125, 6, 245);
      g.lineStyle(3, 0xb67cff, 0.75 + flash);
      g.lineBetween(ax, 220, ax - 95, 310);
      g.lineBetween(ax, 250, ax + 105, 325);
    } else if (theme === 'seal_prasasti') {
      const steles = [w / 2 - 205, w / 2, w / 2 + 205];
      steles.forEach((sx, i) => {
        const glow = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.1);
        g.fillStyle(PALETTE.DAYA_CYAN, glow);
        g.fillRect(sx - 4, 224, 8, 74);
        g.fillStyle(PALETTE.TROPICAL_SUN, 0.75 + glow * 0.25);
        g.fillRect(sx - 8, 254, 16, 6);
      });
      g.lineStyle(2, PALETTE.DAYA_CYAN, 0.45 + 0.3 * Math.sin(t * 3));
      g.lineBetween(steles[0], 257, steles[1], 257);
      g.lineBetween(steles[1], 257, steles[2], 257);
      // Sepasang mata penjaga batu menyala samar di dalam gelap gua
      const eyeAlpha = 0.45 + 0.45 * Math.sin(t * 1.9);
      g.fillStyle(0xf4c96b, eyeAlpha);
      g.fillRect(w / 2 - 14, 266, 8, 4);
      g.fillRect(w / 2 + 6, 266, 8, 4);
    } else if (theme === 'silent_bende') {
      // Kabut Noda bergeser lembut di kejauhan hutan utara
      const drift = (t * 22) % (w + 260);
      g.fillStyle(0x8b4bc9, 0.14);
      g.fillEllipse(drift - 130, 260, 320, 56);
      g.fillEllipse(((drift + 420) % (w + 260)) - 130, 282, 280, 48);
      // Genta Bende emas berayun sangat pelan tertiup angin malam
      const sway = Math.sin(t * 1.6) * 4;
      g.lineStyle(2, 0x8c6239, 0.9);
      g.lineBetween(236, 294, 236 + sway, 354);
      g.fillStyle(PALETTE.TROPICAL_SUN, 0.95);
      g.fillCircle(236 + sway, 368, 20);
      g.fillStyle(0x9c6e26, 1);
      g.fillCircle(236 + sway, 368, 8);
    } else {
      // Matahari pagi naik lembut & cahaya pagi hangat
      const rise = Math.min(28, t * 7);
      const sunY = 308 - rise;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2);
      g.fillStyle(0xfff4c9, 0.25 + pulse * 0.1);
      g.fillCircle(w / 2, sunY, 96 + pulse * 10);
      g.fillStyle(PALETTE.TROPICAL_SUN, 0.95);
      g.fillCircle(w / 2, sunY, 54);
    }
  }

  _applyTextLayout(slide) {
    const w = VIEWPORT.WIDTH;
    const h = VIEWPORT.HEIGHT;
    const bg = this.textBackdropG;
    const bar = this.accentBarG;
    bg.clear();
    bar.clear();

    const accentInt = Number.parseInt(slide.accent.replace('#', ''), 16);

    if (slide.layout === 'bottom') {
      // Pita sinematik halus di bawah (ilustrasi atas-tengah terbuka luas!)
      const y = h - 178;
      bg.fillStyle(0x060c0c, 0.78);
      bg.fillRect(0, y, w, 124);
      bar.fillStyle(accentInt, 0.9);
      bar.fillRect(84, y + 18, 4, 86);

      this.slideTitle.setOrigin(0, 0).setPosition(104, y + 16).setAlign('left');
      this.slideBody
        .setOrigin(0, 0)
        .setPosition(104, y + 46)
        .setAlign('left')
        .setWordWrapWidth(760);
    } else if (slide.layout === 'left') {
      // Komposisi asimetris kiri (karena altar retak ada di kanan!)
      const x = 44;
      const y = 144;
      bg.fillStyle(0x070a10, 0.72);
      bg.fillRect(x - 16, y - 16, 446, 224);
      bar.fillStyle(accentInt, 0.95);
      bar.fillRect(x - 16, y - 16, 4, 224);

      this.slideTitle.setOrigin(0, 0).setPosition(x + 6, y).setAlign('left');
      this.slideBody
        .setOrigin(0, 0)
        .setPosition(x + 6, y + 36)
        .setAlign('left')
        .setWordWrapWidth(404);
    } else if (slide.layout === 'right') {
      // Komposisi asimetris kanan (karena Pendopo & Genta Bende ada di kiri!)
      const x = w - 456;
      const y = 148;
      bg.fillStyle(0x070e12, 0.74);
      bg.fillRect(x - 16, y - 16, 434, 218);
      bar.fillStyle(accentInt, 0.95);
      bar.fillRect(x + 414, y - 16, 4, 218);

      this.slideTitle.setOrigin(0, 0).setPosition(x, y).setAlign('left');
      this.slideBody
        .setOrigin(0, 0)
        .setPosition(x, y + 36)
        .setAlign('left')
        .setWordWrapWidth(398);
    } else {
      // Layout 'top' (Fajar penutup: narasi melayang di langit atas, matahari & karakter di bawah!)
      const y = 60;
      bg.fillStyle(0x071318, 0.62);
      bg.fillRect(w / 2 - 360, y, 720, 128);
      bar.fillStyle(accentInt, 0.9);
      bar.fillRect(w / 2 - 70, y + 38, 140, 2);

      this.slideTitle.setOrigin(0.5, 0).setPosition(w / 2, y + 12).setAlign('center');
      this.slideBody
        .setOrigin(0.5, 0)
        .setPosition(w / 2, y + 50)
        .setAlign('center')
        .setWordWrapWidth(660);
    }
  }

  _drawProgressDots() {
    const g = this.dotsG;
    g.clear();
    const startX = 28;
    const y = VIEWPORT.HEIGHT - 27;
    for (let i = 0; i < SLIDES.length; i += 1) {
      const active = i === this.slideIndex;
      const passed = i < this.slideIndex;
      g.fillStyle(active ? PALETTE.TROPICAL_SUN : passed ? PALETTE.DAYA_CYAN : 0x455956, 1);
      g.fillCircle(startX + i * 18, y, active ? 5 : 3);
    }
  }

  _renderCurrentSlide(instant = false) {
    const slide = SLIDES[this.slideIndex];
    if (!slide) return;

    this._animTime = 0;
    const playerName = gameState.saveData?.player?.name || i18n.t('defaults.playerName');
    this._drawSlideStatic(slide.theme);
    this._applyTextLayout(slide);
    this._drawProgressDots();

    // Tampilkan siluet karakter berjalan di slide terakhir (Fajar Sang Pengembara)
    if (this._heroPreview) {
      const showHero = slide.theme === 'dawn_desa';
      this._heroPreview.container.setVisible(showHero);
      if (showHero) {
        this._heroPreview.container.setPosition(VIEWPORT.WIDTH / 2, 466);
      }
    }

    this.headerLabel.setText(i18n.t('prologue.header'));
    this.slideTitle.setText(i18n.t(`prologue.slides.${slide.id}.title`)).setColor(slide.accent);
    this.btnSkip.setLabel(i18n.t('prologue.skipBtn'));

    const isLast = this.slideIndex === SLIDES.length - 1;
    this.btnNext.setLabel(i18n.t(isLast ? 'prologue.startBtn' : 'prologue.nextBtn'));
    this.tapHint.setText(i18n.t('prologue.tapHint'));

    this.fullBody = i18n.t(`prologue.slides.${slide.id}.body`, { name: playerName });

    if (instant) {
      this.revealedChars = this.fullBody.length;
      this.isTyping = false;
      this.slideBody.setText(this.fullBody);
      this.textContainer.setAlpha(1).setY(0);
    } else {
      this.revealedChars = 0;
      this.typeAccumMs = 0;
      this.isTyping = true;
      this.slideBody.setText('');
      // Animasi teks muncul lembut dari bawah
      this.textContainer.setAlpha(0).setY(12);
      this.tweens.add({
        targets: this.textContainer,
        alpha: 1,
        y: 0,
        duration: 340,
        ease: 'Sine.easeOut',
      });
    }
  }

  _advanceOrReveal() {
    if (this._transitioning || this._inputGuardMs > 0) return;

    if (this.isTyping) {
      this.revealedChars = this.fullBody.length;
      this.isTyping = false;
      this.slideBody.setText(this.fullBody);
      this._inputGuardMs = 160;
      return;
    }

    if (this.slideIndex < SLIDES.length - 1) {
      this._inputGuardMs = 380;
      eventBus.emit(EVENTS.SFX_PLAY, { type: 'chime' });
      this.slideIndex += 1;
      this._renderCurrentSlide(false);
    } else {
      this._finishPrologue();
    }
  }

  _finishPrologue() {
    if (this._transitioning) return;
    this._transitioning = true;
    eventBus.emit(EVENTS.SFX_PLAY, { type: 'chime' });
    this.cameras.main.fadeOut(380, 8, 14, 13);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENES.WORLD, { regionId: 'desa_awal', spawnKey: 'player_spawn' });
    });
  }

  update(_time, delta) {
    if (this._inputGuardMs > 0) {
      this._inputGuardMs = Math.max(0, this._inputGuardMs - delta);
    }

    const dt = delta / 1000;
    this._animTime += dt;

    const slide = SLIDES[this.slideIndex];
    if (slide) {
      this._drawSlideAnimation(slide.theme, this._animTime);
      if (slide.theme === 'dawn_desa' && this._heroPreview?.container?.visible) {
        // Karakter melangkah pelan menyusuri jalan setapak menuju Desa Awal
        const nextY = Math.max(388, this._heroPreview.container.y - dt * 14);
        this._heroPreview.container.setY(nextY);
      }
    }

    // Typewriter narasi halus
    if (this.isTyping) {
      this.typeAccumMs += delta;
      const charsToShow = Math.floor(this.typeAccumMs / 24);
      if (charsToShow > this.revealedChars) {
        this.revealedChars = Math.min(this.fullBody.length, charsToShow);
        this.slideBody.setText(this.fullBody.slice(0, this.revealedChars));
        if (this.revealedChars >= this.fullBody.length) {
          this.isTyping = false;
        }
      }
    }

    // Animasi partikel cahaya latar
    for (const m of this._motes) {
      if (!m.sp || !m.sp.scene) continue;
      m.phase += dt * 1.3;
      m.sp.y -= m.speedY * dt;
      m.sp.x = Math.round(m.baseX + Math.sin(m.phase) * 14);
      m.sp.alpha = 0.2 + (Math.sin(m.phase * 1.4) + 1) * 0.26;
      if (m.sp.y < 46) m.sp.y = VIEWPORT.HEIGHT - 60;
    }
  }

  _cleanup() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this._onKeyDown && this.input?.keyboard) {
      this.input.keyboard.off('keydown', this._onKeyDown);
      this._onKeyDown = null;
    }
    if (this._heroPreview) {
      this._heroPreview.destroy();
      this._heroPreview = null;
    }
    this._motes = [];
  }
}
