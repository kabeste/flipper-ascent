// A launcher drawn from sprites: a gold head on a rod, a steel spring round the rod and a mount
// at the bottom. The spring squeezes by spacing its coils closer, never by stretching pixels.
import { addSprite, artFor, spec } from './art.js';

const COILS = 6;

export class Plunger {
  /** Returns null when the art isn't there, so the caller keeps its code drawing. */
  static make(scene, x, baseY) {
    const keys = ['plunger', 'plunger-rod', 'plunger-coil', 'plunger-base'].map((k) => artFor(k));
    return keys.every(Boolean) ? new Plunger(scene, x, baseY, keys) : null;
  }

  constructor(scene, x, baseY, [head, rod, coil, base]) {
    this.x = x;
    this.baseY = baseY; // top of the mount
    this.headH = spec(head).h;
    this.coilH = spec(coil).h;
    this.rod = scene.add.tileSprite(x, 0, spec(rod).w, 1, rod).setOrigin(0.5, 0);
    this.coils = Array.from({ length: COILS }, () => addSprite(scene, coil, x, 0).setOrigin(0.5, 0));
    this.base = addSprite(scene, base, x, baseY).setOrigin(0.5, 0);
    this.head = addSprite(scene, head, x, 0).setOrigin(0.5, 0);
  }

  get parts() {
    return [this.rod, ...this.coils, this.base, this.head];
  }

  /** Puts the head's top surface (where the ball sits) at `y`; the spring fills the rest. */
  set(y) {
    const top = y + this.headH; // the spring starts under the head
    const len = Math.max(1, this.baseY - top);
    this.head.setPosition(this.x, Math.round(y));
    this.rod.setPosition(this.x, Math.round(top)).setSize(this.rod.width, Math.ceil(len));
    const span = Math.max(0, len - this.coilH);
    this.coils.forEach((c, i) => c.setPosition(this.x, Math.round(top + (span * i) / (COILS - 1))));
  }
}
