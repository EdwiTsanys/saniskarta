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

export default game;
