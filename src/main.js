import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import { VIEW_W, VIEW_H, COLORS } from './constants.js';

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: VIEW_W,
  height: VIEW_H,
  backgroundColor: COLORS.bg,
  antialias: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [GameScene],
});

// Handy for debugging in the console; left out of release builds.
if (import.meta.env.DEV) window.__game = game;
