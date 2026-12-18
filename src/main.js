import Phaser from 'phaser';
import '@fontsource/grenze-gotisch/latin-600.css';
import '@fontsource/grenze-gotisch/latin-700.css';
import { TitleScene } from './scenes/TitleScene.js';
import { GameScene } from './scenes/GameScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { KeysScene } from './scenes/KeysScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { VIEW_W, VIEW_H, COLORS } from './constants.js';
import { unlockAudio } from './sfx.js';

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: VIEW_W,
  height: VIEW_H,
  backgroundColor: COLORS.bg,
  antialias: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 4 }, // up to four fingers at once on touch screens
  scene: [TitleScene, GameScene, PauseScene, KeysScene, ShopScene],
});

// Browsers only let sound start from a tap or key press; iPhones want the end of a tap.
for (const event of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(event, unlockAudio, true);

// Handy for debugging in the console; left out of release builds.
if (import.meta.env.DEV) window.__game = game;
