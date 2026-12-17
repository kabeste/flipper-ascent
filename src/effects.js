// Game feel: heat haze and drifting embers over the whole screen, and sparks on hits.
import Phaser from 'phaser';
import { VIEW_W, VIEW_H } from './constants.js';
import { reducedEffects } from './settings.js';

const HAZE_W = 48;
const HAZE_H = 96;

/** A tiny white square, the one particle texture. */
function sparkTexture(scene) {
  if (scene.textures.exists('spark')) return;
  scene.add.graphics().fillStyle(0xffffff, 1).fillRect(0, 0, 3, 3).generateTexture('spark', 3, 3).destroy();
}

/**
 * The air of the climb. Low down: heat haze wavers over everything and embers drift up the
 * screen. Higher up both fade, and pale dust motes take over. `heat` runs from 1 (the Inferno)
 * to 0 (the upper tables).
 */
export class Atmosphere {
  constructor(scene) {
    this.scene = scene;
    this.reduced = reducedEffects();
    sparkTexture(scene);
    const rise = (tint, speed, life, alpha) => scene.add.particles(0, 0, 'spark', {
      x: { min: 0, max: VIEW_W }, y: VIEW_H + 4,
      speedY: { min: -speed, max: -speed * 0.35 }, speedX: { min: -14, max: 14 },
      lifespan: { min: life, max: life * 2 }, scale: { start: 1, end: 0.3 }, alpha: { start: alpha, end: 0 },
      tint, blendMode: 'ADD', emitting: false,
    }).setScrollFactor(0).setDepth(8);
    this.embers = rise([0xff6a1f, 0xffa040, 0xff3b2f], 110, 4500, 1);
    this.motes = rise([0xdfe8ff, 0xc8d8f0], 22, 9000, 0.35);
    this.heat = -1;
    if (!this.reduced) {
      // The haze: a small map of wavering bands, redrawn each frame and stretched over the screen.
      this.hazeTex = scene.textures.exists('haze') ? scene.textures.get('haze') : scene.textures.createCanvas('haze', HAZE_W, HAZE_H);
      this.haze = scene.cameras.main.filters.internal.addDisplacement('haze', 0, 0);
    }
  }

  setHeat(heat) {
    if (heat === this.heat) return;
    this.heat = heat;
    const slow = this.reduced ? 3 : 1;
    this.embers.emitting = heat > 0;
    if (heat > 0) this.embers.frequency = (heat >= 1 ? 110 : 320) * slow;
    this.motes.emitting = heat < 1;
    if (heat < 1) this.motes.frequency = (heat > 0 ? 520 : 260) * slow;
  }

  update(now) {
    if (!this.haze) return;
    const strength = Math.max(0, this.heat);
    this.haze.active = strength > 0;
    if (!strength) return;
    this.haze.x = 0.004 * strength;
    this.haze.y = 0.0025 * strength;
    const ctx = this.hazeTex.getContext();
    const img = ctx.getImageData(0, 0, HAZE_W, HAZE_H);
    for (let y = 0; y < HAZE_H; y++) {
      for (let x = 0; x < HAZE_W; x++) {
        // Bands rising up the screen, bent a little sideways: shimmer over hot air.
        const v = Math.sin(y * 0.35 + now * 5 + Math.sin(x * 0.4 + now * 1.3) * 1.6) * Math.sin(x * 0.18 - now * 0.7);
        const i = (y * HAZE_W + x) * 4;
        img.data[i] = 128 + 127 * v;
        img.data[i + 1] = 128 + 127 * Math.sin(y * 0.22 + now * 3.3 + x * 0.1);
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    this.hazeTex.refresh();
  }
}

/** Sparks flying off the ball where it hits something. */
export class Sparks {
  constructor(scene) {
    sparkTexture(scene);
    this.reduced = reducedEffects();
    this.emitter = scene.add.particles(0, 0, 'spark', {
      speed: { min: 90, max: 300 }, lifespan: { min: 220, max: 480 }, gravityY: 500,
      scale: { start: 1.2, end: 0 }, alpha: { start: 1, end: 0.2 },
      tint: [0xffd36a, 0xff9a3c, 0xff5a3c], blendMode: 'ADD', emitting: false,
    }).setDepth(6);
  }

  /** `strength` from 0 to 1 sets how many. */
  burst(x, y, strength) {
    const n = Math.round(4 + 14 * Phaser.Math.Clamp(strength, 0, 1));
    this.emitter.explode(this.reduced ? Math.ceil(n / 3) : n, x, y);
  }
}
