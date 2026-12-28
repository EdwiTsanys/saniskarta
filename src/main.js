import Phaser from 'phaser';
import { createGameConfig } from './config/gameConfig.js';
import { BootScene } from './scenes/BootScene.js';
import { CharacterCreateScene } from './scenes/CharacterCreateScene.js';
import { DungeonScene } from './scenes/DungeonScene.js';
import { HomeScene } from './scenes/HomeScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { UIScene } from './scenes/UIScene.js';
import { WorldScene } from './scenes/WorldScene.js';

const config = createGameConfig([
  BootScene,
  PreloadScene,
  TitleScene,
  CharacterCreateScene,
  WorldScene,
  DungeonScene,
  HomeScene,
  UIScene,
]);

const game = new Phaser.Game(config);

// Pastikan Phaser ScaleManager mengisi penuh layar HP (termasuk layar 20:9 saat Landscape
// tanpa bar hitam kiri/kanan) sambil menjaga koordinat sentuh tetap 100% akurat.
function scheduleScaleRefresh() {
  if (!game?.scale) return;
  const doRefresh = () => {
    try {
      const container = document.getElementById('game-container');
      const vw = Math.round(window.visualViewport?.width || window.innerWidth);
      const vh = Math.round(window.visualViewport?.height || window.innerHeight);
      const isCoarse =
        window.matchMedia?.('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0;

      if (container) {
        if (isCoarse || vw <= 1024) {
          container.style.width = `${vw}px`;
          container.style.height = `${vh}px`;
        } else {
          container.style.width = '';
          container.style.height = '';
        }
      }

      game.scale.refresh();

      // Pada HP Landscape, isi 100% penuh kiri-ke-kanan & sinkronkan displayScale agar sentuhan presisi
      const canvas = game.canvas;
      if (canvas && isCoarse && vw > vh) {
        canvas.style.width = `${vw}px`;
        canvas.style.height = `${vh}px`;
        canvas.style.marginLeft = '0px';
        canvas.style.marginTop = '0px';
        game.scale.updateBounds();
        if (game.scale.canvasBounds.width > 0 && game.scale.canvasBounds.height > 0) {
          game.scale.displayScale.set(
            game.scale.baseSize.width / game.scale.canvasBounds.width,
            game.scale.baseSize.height / game.scale.canvasBounds.height,
          );
        }
      }
    } catch {
      // Abaikan jika kanvas belum siap
    }
  };
  doRefresh();
  setTimeout(doRefresh, 120);
  setTimeout(doRefresh, 350);
}

if (typeof window !== 'undefined') {
  window.addEventListener('resize', scheduleScaleRefresh);
  window.addEventListener('orientationchange', scheduleScaleRefresh);
  window.addEventListener('fullscreenchange', scheduleScaleRefresh);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleScaleRefresh);
  }
  game.events.once('ready', scheduleScaleRefresh);
  scheduleScaleRefresh();

  const hintClose = document.getElementById('rotate-hint-close');
  const hintBox = document.getElementById('rotate-hint');
  if (hintClose && hintBox) {
    hintClose.addEventListener('click', () => {
      hintBox.classList.remove('visible');
    });
  }
}

export default game;
