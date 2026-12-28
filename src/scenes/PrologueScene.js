import Phaser from 'phaser';
import { EVENTS, PALETTE, SCENES, VIEWPORT } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { gameState } from '../core/GameState.js';
import { i18n } from '../core/LocalizationManager.js';
import { PixelButton } from '../ui/components/PixelButton.js';

const SLIDES = [
  { id: 'slide1', theme: 'ancient_spring', moteTex: 'px_mote_daya', accent: '#4de1c1' },
  { id: 'slide2', theme: 'fracture_noda', moteTex: 'px_mote_gold', accent: '#b67cff' },
  { id: 'slide3', theme: 'seal_prasasti', moteTex: 'px_mote_daya', accent: '#f4c96b' },
  { id: 'slide4', theme: 'silent_bende', moteTex: 'px_mote_daya', accent: '#c9a152' },
  { id: 'slide5', theme: 'dawn_desa', moteTex: 'px_mote_gold', accent: '#8fd14f' },
];

/**
 * PrologueScene: Prolog sinematik 5 babak yang menampilkan ilustrasi latar pixel-art
 * bergantian dari zaman silam hingga pagi ini di Desa Awal, terinspirasi motif folklor Nusantara.
 * Mendukung klik/tap layar, tombol Spasi/Enter, dan tombol Lewati (Skip) di Desktop & HP.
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
    this._motes = [];
    this._unsubs = [];
  }

  create() {
    this.slideIndex = 0;
    this._transitioning = false;
    this._motes = [];

    gameState.setActiveScene(SCENES.PROLOGUE);
    this.cameras.main.setBackgroundColor(0x091110);

    // Layer latar ilustrasi pixel-art berganti tiap babak
    this.bgGraphics = this.add.graphics().setDepth(1);
    this._spawnMotes();

    // Letterbox sinematik atas & bawah + vignette halus di tengah agar teks terbaca super jelas
    const w = VIEWPORT.WIDTH;
    const h = VIEWPORT.HEIGHT;
    const cine = this.add.graphics().setDepth(10);
    cine.fillStyle(0x060b0b, 0.96);
    cine.fillRect(0, 0, w, 54);
    cine.fillRect(0, h - 64, w, 64);
    cine.lineStyle(1, PALETTE.WOOD_BORDER, 0.55);
    cine.lineBetween(0, 54, w, 54);
    cine.lineBetween(0, h - 64, w, h - 64);

    // Kotak teks narasi terpusat di tengah layar
    this.textPanelBg = this.add.graphics().setDepth(15);
    this.textPanelBg.fillStyle(0x0a1413, 0.78);
    this.textPanelBg.fillRect(w / 2 - 360, h / 2 - 96, 720, 196);
    this.textPanelBg.lineStyle(2, PALETTE.WOOD_BORDER, 0.8);
    this.textPanelBg.strokeRect(w / 2 - 360, h / 2 - 96, 720, 196);

    // Header atas: label prolog & indikator babak (1 / 5)
    this.headerLabel = this.add
      .text(28, 27, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#c9be9f',
      })
      .setOrigin(0, 0.5)
      .setDepth(20);

    this.stepIndicator = this.add
      .text(w - 86, 27, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(1, 0.5)
      .setDepth(20);

    // Judul babak & narasi di tengah
    this.slideTitle = this.add
      .text(w / 2, h / 2 - 64, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#f4c96b',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.slideBody = this.add
      .text(w / 2, h / 2 + 12, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '14px',
        color: '#f3ead3',
        align: 'center',
        wordWrap: { width: 650 },
        lineSpacing: 8,
      })
      .setOrigin(0.5)
      .setDepth(20);

    // Petunjuk tap/spasi di bawah panel tengah
    this.continueHint = this.add
      .text(w / 2, h / 2 + 82, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#4de1c1',
      })
      .setOrigin(0.5)
      .setDepth(20);

    // Zona klik/sentuh area layar untuk lanjut cerita dengan nyaman di HP & PC
    this.tapZone = this.add
      .rectangle(w / 2, h / 2, w, h - 120, 0x000000, 0)
      .setDepth(18)
      .setInteractive({ useHandCursor: true });
    this.tapZone.on('pointerdown', () => this._advanceOrReveal());

    // Tombol kontrol di bar bawah
    this.btnNext = new PixelButton(this, {
      x: w / 2,
      y: h - 32,
      width: 210,
      height: 34,
      label: '',
      fontSize: '12px',
      variant: 'primary',
      onClick: () => this._advanceOrReveal(),
    });
    this.btnNext.container.setDepth(25);

    this.btnSkip = new PixelButton(this, {
      x: w - 92,
      y: h - 32,
      width: 146,
      height: 30,
      label: '',
      fontSize: '11px',
      variant: 'secondary',
      onClick: () => this._finishPrologue(),
    });
    this.btnSkip.container.setDepth(25);

    // Input keyboard (Spasi / Enter / E)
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
    this.cameras.main.fadeIn(450, 8, 14, 13);
  }

  _spawnMotes() {
    for (let i = 0; i < 24; i += 1) {
      const x = Phaser.Math.Between(30, VIEWPORT.WIDTH - 30);
      const y = Phaser.Math.Between(64, VIEWPORT.HEIGHT - 74);
      const sp = this.add
        .image(x, y, i % 2 === 0 ? 'px_mote_daya' : 'px_mote_gold')
        .setScale(2)
        .setAlpha(0.35)
        .setDepth(5);
      this._motes.push({
        sp,
        baseX: x,
        speedY: Phaser.Math.FloatBetween(6, 16),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }
  }

  _drawSlideArtwork(theme) {
    const g = this.bgGraphics;
    const w = VIEWPORT.WIDTH;
    const h = VIEWPORT.HEIGHT;
    g.clear();

    if (theme === 'ancient_spring') {
      // Babak 1: Fajar Zaman Silam & Sendang Daya Saniskara (Banyu Panguripan)
      g.fillStyle(0x10242c, 1);
      g.fillRect(0, 0, w, 170);
      g.fillStyle(0x18393d, 1);
      g.fillRect(0, 170, w, 150);
      g.fillStyle(0x132e27, 1);
      g.fillRect(0, 320, w, h - 320);

      // Pegunungan purba berlapis
      g.fillStyle(0x153033, 1);
      g.fillTriangle(-40, 340, 220, 140, 480, 340);
      g.fillTriangle(360, 340, 680, 120, w + 60, 340);

      // Pancaran cahaya Mata Air Daya di tengah-bawah
      g.fillStyle(PALETTE.DAYA_CYAN, 0.14);
      g.fillCircle(w / 2, 340, 170);
      g.fillStyle(PALETTE.DAYA_CYAN, 0.28);
      g.fillCircle(w / 2, 360, 95);
      g.fillStyle(0x227a8a, 0.9);
      g.fillEllipse(w / 2, 415, 420, 90);
      g.fillStyle(PALETTE.DAYA_CYAN, 0.75);
      g.fillEllipse(w / 2, 415, 220, 42);
      // Pilar cahaya naik ke langit
      g.fillStyle(0xe3fff8, 0.18);
      g.fillRect(w / 2 - 18, 60, 36, 355);
    } else if (theme === 'fracture_noda') {
      // Babak 2: Retaknya Keseimbangan & Lahirnya Noda Saniskara
      g.fillStyle(0x1d1126, 1);
      g.fillRect(0, 0, w, 200);
      g.fillStyle(0x2e1736, 1);
      g.fillRect(0, 200, w, 140);
      g.fillStyle(0x17121c, 1);
      g.fillRect(0, 340, w, h - 340);

      // Awan kelam & aura Noda ungu
      g.fillStyle(0x8b4bc9, 0.2);
      g.fillCircle(w / 2, 230, 210);
      g.fillStyle(0xd94e4e, 0.14);
      g.fillCircle(w / 2, 290, 120);

      // Altar batu retak & celah Noda menyala
      g.fillStyle(0x3a3242, 1);
      g.fillRect(w / 2 - 160, 360, 320, 80);
      g.fillStyle(0x8b4bc9, 0.95);
      g.fillRect(w / 2 - 8, 120, 16, 310);
      g.fillStyle(0xd8a8ff, 0.85);
      g.fillRect(w / 2 - 3, 140, 6, 280);
      // Cabang retakan
      g.lineStyle(4, 0x8b4bc9, 0.85);
      g.lineBetween(w / 2, 240, w / 2 - 110, 330);
      g.lineBetween(w / 2, 260, w / 2 + 120, 350);
    } else if (theme === 'seal_prasasti') {
      // Babak 3: Segel Batu Prasasti & Penjaga Gua Tirta Purba
      g.fillStyle(0x121d24, 1);
      g.fillRect(0, 0, w, 240);
      g.fillStyle(0x19292e, 1);
      g.fillRect(0, 240, w, h - 240);

      // Siluet Mulut Gua Batu Purba
      g.fillStyle(0x2c363b, 1);
      g.fillTriangle(120, 440, w / 2, 95, w - 120, 440);
      g.fillStyle(0x0b1114, 1);
      g.fillEllipse(w / 2, 370, 220, 190);

      // 3 Batu Prasasti menyala cyan-emas menyegel gua
      const steles = [w / 2 - 210, w / 2, w / 2 + 210];
      for (const sx of steles) {
        g.fillStyle(0x4c595e, 1);
        g.fillRect(sx - 18, 290, 36, 130);
        g.fillStyle(PALETTE.DAYA_CYAN, 0.9);
        g.fillRect(sx - 4, 312, 8, 70);
        g.fillStyle(PALETTE.TROPICAL_SUN, 0.95);
        g.fillRect(sx - 8, 340, 16, 6);
      }
      // Garis energi segel antar prasasti
      g.lineStyle(2, PALETTE.DAYA_CYAN, 0.65);
      g.lineBetween(steles[0], 343, steles[1], 343);
      g.lineBetween(steles[1], 343, steles[2], 343);
    } else if (theme === 'silent_bende') {
      // Babak 4: Malam Berkabut di Desa Awal & Sunyinya Genta Bende
      g.fillStyle(0x0d1924, 1);
      g.fillRect(0, 0, w, 250);
      g.fillStyle(0x14262b, 1);
      g.fillRect(0, 250, w, h - 250);

      // Bulan sabit pucat
      g.fillStyle(0xf3ead3, 0.85);
      g.fillCircle(w - 150, 115, 28);
      g.fillStyle(0x0d1924, 1);
      g.fillCircle(w - 138, 108, 25);

      // Siluet Hutan Purba di kejauhan utara dengan kabut ungu samar
      g.fillStyle(0x8b4bc9, 0.16);
      g.fillRect(0, 240, w, 90);
      g.fillStyle(0x10211c, 1);
      for (let tx = 0; tx < w; tx += 44) {
        const th = 50 + ((tx * 13) % 45);
        g.fillRect(tx, 340 - th, 34, th + 20);
      }

      // Siluet Pendopo Desa & Genta Bende emas di kiri-bawah
      g.fillStyle(0x2e1c13, 1);
      g.fillTriangle(120, 360, 250, 290, 380, 360);
      g.fillRect(150, 360, 14, 90);
      g.fillRect(336, 360, 14, 90);
      // Genta Bende tergantung diam
      g.fillStyle(PALETTE.TROPICAL_SUN, 0.9);
      g.fillCircle(250, 392, 18);
      g.fillStyle(0x9c6e26, 1);
      g.fillCircle(250, 392, 7);
    } else {
      // Babak 5: Fajar Cerah di Desa Awal — Langkah Pertama Pengembara
      g.fillStyle(0x214a5c, 1);
      g.fillRect(0, 0, w, 150);
      g.fillStyle(0x4c7a78, 1);
      g.fillRect(0, 150, w, 110);
      g.fillStyle(0xe6a85c, 0.65);
      g.fillRect(0, 230, w, 90);
      g.fillStyle(0x2e6138, 1);
      g.fillRect(0, 320, w, h - 320);

      // Matahari pagi terbit di balik pegunungan
      g.fillStyle(PALETTE.TROPICAL_SUN, 0.95);
      g.fillCircle(w / 2, 290, 56);
      g.fillStyle(0xfff4c9, 0.45);
      g.fillCircle(w / 2, 290, 92);

      // Pegunungan hijau & sawah terasering
      g.fillStyle(0x1f4736, 1);
      g.fillTriangle(-20, 340, 210, 200, 440, 340);
      g.fillTriangle(480, 340, 740, 195, w + 40, 340);

      // Jalan setapak desa & siluet rumah kayu hangat
      g.fillStyle(0x9e7850, 1);
      g.fillTriangle(w / 2 - 20, 320, w / 2 + 20, 320, w / 2 + 120, h);
      g.fillTriangle(w / 2 - 20, 320, w / 2 - 120, h, w / 2 + 120, h);
      g.fillStyle(0x5c361e, 1);
      g.fillRect(140, 330, 88, 56);
      g.fillTriangle(128, 334, 184, 294, 240, 334);
      g.fillStyle(PALETTE.TROPICAL_SUN, 0.9);
      g.fillRect(174, 352, 20, 18); // Jendela menyala hangat
    }
  }

  _renderCurrentSlide(instant = false) {
    const slide = SLIDES[this.slideIndex];
    if (!slide) return;

    const playerName = gameState.saveData?.player?.name || i18n.t('defaults.playerName');
    this._drawSlideArtwork(slide.theme);

    this.headerLabel.setText(i18n.t('prologue.header'));
    this.stepIndicator.setText(`${this.slideIndex + 1} / ${SLIDES.length}`);
    this.slideTitle.setText(i18n.t(`prologue.slides.${slide.id}.title`)).setColor(slide.accent);
    this.btnSkip.setLabel(i18n.t('prologue.skipBtn'));

    const isLast = this.slideIndex === SLIDES.length - 1;
    this.btnNext.setLabel(i18n.t(isLast ? 'prologue.startBtn' : 'prologue.nextBtn'));
    this.continueHint.setText(i18n.t('prologue.tapHint'));

    this.fullBody = i18n.t(`prologue.slides.${slide.id}.body`, { name: playerName });

    if (instant) {
      this.revealedChars = this.fullBody.length;
      this.isTyping = false;
      this.slideBody.setText(this.fullBody);
    } else {
      this.revealedChars = 0;
      this.typeAccumMs = 0;
      this.isTyping = true;
      this.slideBody.setText('');
    }
  }

  _advanceOrReveal() {
    if (this._transitioning) return;

    if (this.isTyping) {
      // Tap/spasi pertama menyelesaikan typewriter tanpa langsung melompati babak
      this.revealedChars = this.fullBody.length;
      this.isTyping = false;
      this.slideBody.setText(this.fullBody);
      return;
    }

    if (this.slideIndex < SLIDES.length - 1) {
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
    // Typewriter narasi halus (~42 karakter/detik)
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
    const dt = delta / 1000;
    for (const m of this._motes) {
      if (!m.sp || !m.sp.scene) continue;
      m.phase += dt * 1.3;
      m.sp.y -= m.speedY * dt;
      m.sp.x = Math.round(m.baseX + Math.sin(m.phase) * 14);
      m.sp.alpha = 0.2 + (Math.sin(m.phase * 1.4) + 1) * 0.28;
      if (m.sp.y < 58) m.sp.y = VIEWPORT.HEIGHT - 70;
    }
  }

  _cleanup() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this._onKeyDown && this.input?.keyboard) {
      this.input.keyboard.off('keydown', this._onKeyDown);
      this._onKeyDown = null;
    }
    this._motes = [];
  }
}
