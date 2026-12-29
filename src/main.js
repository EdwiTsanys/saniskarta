import { inject as injectAnalytics } from '@vercel/analytics';
import Phaser from 'phaser';
import { VIEWPORT } from './config/constants.js';

if (typeof window !== 'undefined') {
  injectAnalytics();
}
import { createGameConfig } from './config/gameConfig.js';
import { BootScene } from './scenes/BootScene.js';
import { CharacterCreateScene } from './scenes/CharacterCreateScene.js';
import { DungeonScene } from './scenes/DungeonScene.js';
import { HomeScene } from './scenes/HomeScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { PrologueScene } from './scenes/PrologueScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { UIScene } from './scenes/UIScene.js';
import { WorldScene } from './scenes/WorldScene.js';

const config = createGameConfig([
  BootScene,
  PreloadScene,
  TitleScene,
  CharacterCreateScene,
  PrologueScene,
  WorldScene,
  DungeonScene,
  HomeScene,
  UIScene,
]);

const game = new Phaser.Game(config);

/**
 * Mengatur skala kanvas secara presisi tanpa bug double-centering:
 * - Di HP Landscape: mengisi 100% lebar & tinggi layar penuh (tanpa pita hitam kiri/kanan).
 * - Di HP Portrait & Desktop: menjaga rasio 16:9 simetris di tengah.
 * - Selalu menyinkronkan Phaser ScaleManager.canvasBounds & displayScale agar sentuhan 100% akurat.
 */
function applyCanvasFit() {
  const container = document.getElementById('game-container');
  const canvas = game?.canvas;
  if (!container || !canvas || !game?.scale) return;

  const isMobile =
    window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth <= 1024;
  const vw = Math.max(window.innerWidth, Math.round(window.visualViewport?.width || 0));
  const vh = Math.round(window.visualViewport?.height || window.innerHeight);

  if (isMobile) {
    container.style.width = `${vw}px`;
    container.style.height = `${vh}px`;
  } else {
    const availW = Math.min(1280, Math.max(320, vw - 24));
    const availH = Math.min(720, Math.max(180, vh - 24));
    const fitScale = Math.min(availW / VIEWPORT.WIDTH, availH / VIEWPORT.HEIGHT);
    const boxW = Math.max(1, Math.floor(VIEWPORT.WIDTH * fitScale));
    const boxH = Math.max(1, Math.floor(VIEWPORT.HEIGHT * fitScale));
    container.style.width = `${boxW + 4}px`;
    container.style.height = `${boxH + 4}px`;
  }

  const cw = container.clientWidth || vw;
  const ch = container.clientHeight || vh;

  let targetW;
  let targetH;
  if (isMobile && cw > ch) {
    // Mode HP Landscape: penuh edge-to-edge kiri ke kanan & atas ke bawah!
    targetW = cw;
    targetH = ch;
  } else {
    // Mode Desktop atau HP Portrait: fit 16:9 tajam & simetris di tengah
    const scale = Math.min(cw / VIEWPORT.WIDTH, ch / VIEWPORT.HEIGHT);
    targetW = Math.max(1, Math.floor(VIEWPORT.WIDTH * scale));
    targetH = Math.max(1, Math.floor(VIEWPORT.HEIGHT * scale));
  }

  canvas.style.width = `${targetW}px`;
  canvas.style.height = `${targetH}px`;
  canvas.style.margin = '0px';

  game.scale.updateBounds();
  if (game.scale.canvasBounds.width > 0 && game.scale.canvasBounds.height > 0) {
    game.scale.displayScale.set(
      VIEWPORT.WIDTH / game.scale.canvasBounds.width,
      VIEWPORT.HEIGHT / game.scale.canvasBounds.height,
    );
  }
}

function scheduleCanvasFit() {
  applyCanvasFit();
  setTimeout(applyCanvasFit, 120);
  setTimeout(applyCanvasFit, 360);
}

if (typeof window !== 'undefined') {
  game.events.once('ready', scheduleCanvasFit);
  window.addEventListener('resize', scheduleCanvasFit);
  window.addEventListener('orientationchange', scheduleCanvasFit);
  window.addEventListener('fullscreenchange', scheduleCanvasFit);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleCanvasFit);
  }

  // Tombol Fullscreen global (berfungsi di Menu Awal, Buat Karakter, & dalam game!)
  const fsBtn = document.getElementById('btn-fullscreen');
  const syncFsBtn = () => {
    if (!fsBtn) return;
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    fsBtn.classList.toggle('active', isFs);
    fsBtn.textContent = isFs ? '❐' : '⛶';
  };
  document.addEventListener('fullscreenchange', syncFsBtn);
  document.addEventListener('webkitfullscreenchange', syncFsBtn);

  if (fsBtn) {
    fsBtn.addEventListener('click', async () => {
      try {
        const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
        if (!isFs) {
          const el = document.documentElement;
          if (el.requestFullscreen) {
            await el.requestFullscreen();
          } else if (el.webkitRequestFullscreen) {
            el.webkitRequestFullscreen();
          }
          if (window.screen?.orientation?.lock) {
            window.screen.orientation.lock('landscape').catch(() => {});
          }
        } else if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      } catch {
        // Fallback aman jika browser membatasi Fullscreen API
      } finally {
        syncFsBtn();
        scheduleCanvasFit();
      }
    });
  }

  const hintClose = document.getElementById('rotate-hint-close');
  const hintBox = document.getElementById('rotate-hint');
  if (hintClose && hintBox) {
    hintClose.addEventListener('click', () => {
      hintBox.classList.remove('visible');
    });
  }
}

export default game;
