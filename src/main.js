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

// Pastikan Phaser ScaleManager selalu memperbarui ukuran kanvas penuh saat HP dirotasi
// atau address bar browser mobile naik/turun (visualViewport resize).
function scheduleScaleRefresh() {
  if (!game?.scale) return;
  const doRefresh = () => {
    try {
      const container = document.getElementById('game-container');
      if (container && window.visualViewport) {
        const isCoarse =
          window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth <= 1024;
        if (isCoarse) {
          container.style.width = `${Math.round(window.visualViewport.width)}px`;
          container.style.height = `${Math.round(window.visualViewport.height)}px`;
        } else {
          container.style.width = '';
          container.style.height = '';
        }
      }
      game.scale.refresh();
    } catch {
      // Abaikan jika scene belum siap
    }
  };
  doRefresh();
  setTimeout(doRefresh, 150);
  setTimeout(doRefresh, 400);
}

if (typeof window !== 'undefined') {
  window.addEventListener('resize', scheduleScaleRefresh);
  window.addEventListener('orientationchange', scheduleScaleRefresh);
  window.addEventListener('fullscreenchange', scheduleScaleRefresh);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleScaleRefresh);
  }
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
