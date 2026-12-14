import Phaser from 'phaser';
import { VIEW_W, HUD_H, FIELD, FLIPPER, PHYS, COLORS } from '../constants.js';
import { Sim } from '../sim.js';
import { TABLES } from '../tables.js';
import { drawCurled, drawUncurled } from '../demon.js';
import { sfx, toggleMute, unlockAudio } from '../sfx.js';

const FONT = 'Georgia, serif';
const STAND = 20; // height of the standing demon's middle above its feet
const PLUNGER_TRAVEL = 45;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    this.table = TABLES[0];
    this.sim = new Sim(this.table);
    this.charge = 0;
    this.charging = false;
    this.spin = 0;
    this.actor = null; // the uncurled demon during automatic scenes
    this.trail = [];
    this.flash = { bumper: {}, sling: {} };
    this.ascents = 0;
    this.falls = 0;

    const cam = this.cameras.main;
    cam.setScroll(0, -HUD_H);
    Phaser.Actions.AddEffectBloom(cam, { threshold: 0.4, blurRadius: 3, blurSteps: 4, blendAmount: 0.6 });

    this.drawTable();
    this.gfx = this.add.graphics();
    this.createHud();
    this.setupInput();
  }

  // ---------------------------------------------------------------- setup

  drawTable() {
    const { walls, platform: p } = this.table;
    const g = this.add.graphics();
    // Thick dim stroke with a thin bright core.
    for (const [w, c] of [[9, COLORS.wallDim], [3, COLORS.wall]]) {
      g.lineStyle(w, c, 1);
      for (const s of walls) if (!s.gate) g.lineBetween(s.ax, s.ay, s.bx, s.by);
    }
    for (const s of walls) if (s.gate) g.lineStyle(2, COLORS.wall, 0.35).lineBetween(s.ax, s.ay, s.bx, s.by);

    // The exit: a gold platform and a doorway through to the launch shaft.
    g.fillStyle(COLORS.bg, 1).fillRect(p.bx - 6, p.by - 52, 12, 48);
    g.lineStyle(2, COLORS.platform, 0.8).strokeRect(p.bx - 6, p.by - 52, 12, 48);
    g.lineStyle(p.r * 2, COLORS.platform, 1).lineBetween(p.ax, p.ay, FIELD.right - 4, p.by);
  }

  createHud() {
    const bar = this.add.graphics().setScrollFactor(0).setDepth(10);
    bar.fillStyle(0x07040d, 1).fillRect(0, 0, VIEW_W, HUD_H);
    bar.lineStyle(2, COLORS.wallDim, 1).lineBetween(0, HUD_H - 1, VIEW_W, HUD_H - 1);
    const text = (x, y, str, size, color) => this.add.text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color })
      .setScrollFactor(0).setDepth(11);
    text(16, 12, this.table.name.toUpperCase(), 24, '#ff6b81');
    this.hudStats = text(VIEW_W - 16, 14, '', 18, '#e9dcff').setOrigin(1, 0);
    text(VIEW_W / 2, 60, 'Z  /  flippers     X  .  air-jump     SPACE launch     M mute     R reset', 14, '#b9a6d6').setOrigin(0.5);
    this.updateStats();
  }

  updateStats() {
    this.hudStats.setText(`Ascents ${this.ascents}    Falls ${this.falls}`);
  }

  setupInput() {
    const K = Phaser.Input.Keyboard.KeyCodes;
    // addKeys also stops the browser acting on these (Space scrolls, / opens Firefox's search).
    this.keys = this.input.keyboard.addKeys({
      z: K.Z, slash: K.FORWARD_SLASH, left: K.LEFT, right: K.RIGHT,
      jumpLeft: K.X, jumpRight: K.PERIOD, space: K.SPACE, mute: K.M, reset: K.R,
    });
    this.input.keyboard.on('keydown', unlockAudio);
    const { jumpLeft, jumpRight, mute, reset } = this.keys;
    jumpLeft.on('down', () => this.sim.jump(-1));
    jumpRight.on('down', () => this.sim.jump(1));
    mute.on('down', toggleMute);
    reset.on('down', () => {
      if (this.sim.active) this.sim.resetBall();
    });
    for (const key of ['z', 'slash', 'left', 'right']) this.keys[key].on('down', sfx.flipper);
  }

  // ---------------------------------------------------------------- update

  update(_t, deltaMs) {
    const dt = Math.min(deltaMs, 50) / 1000;
    const k = this.keys;
    const sim = this.sim;
    sim.left = k.z.isDown || k.left.isDown;
    sim.right = k.slash.isDown || k.right.isDown;

    if (k.space.isDown && sim.readyToLaunch) {
      this.charging = true;
      this.charge = Math.min(1, this.charge + dt * PHYS.chargeRate);
    } else if (this.charging) {
      sim.launch(this.charge);
      this.charging = false;
      this.charge = 0;
    }

    for (const e of sim.update(dt)) this.handle(e);
    for (const group of Object.values(this.flash)) {
      for (const i of Object.keys(group)) group[i] = Math.max(0, group[i] - dt * 5);
    }
    this.render(dt);
  }

  handle({ type, value }) {
    sfx[type]?.(value);
    if (type in this.flash) this.flash[type][value] = 1;
    if (type === 'landed') this.ascend();
    if (type === 'drain') this.crawlOut();
    if (type === 'escaped') this.sim.resetBall(); // should never happen; don't strand the player
  }

  // ---------------------------------------------------------------- automatic scenes

  /** Uncurl on the platform, walk into the shaft, curl up and fire toward the next table. */
  ascend() {
    this.ascents += 1;
    this.updateStats();
    const p = this.table.platform;
    const floor = p.ay - p.r;
    const a = this.actor = { x: this.sim.ball.x, y: floor - PHYS.ballR, pose: 'curled', dir: 1 };
    this.tweens.chain({
      targets: a,
      tweens: [
        { y: floor - STAND, duration: 120, delay: 250, onStart: () => { a.pose = 'walk'; } },
        { x: FIELD.laneX, duration: 800, delay: 150 },
        { y: floor - PHYS.ballR, duration: 120, onComplete: () => { a.pose = 'curled'; } },
        { y: -140, duration: 380, delay: 250, ease: 'Quad.easeIn', onStart: () => sfx.launch(1) },
      ],
      onComplete: () => this.enterFromBelow(),
    });
  }

  /** Day 1 has one table, so every ascent arrives back at the bottom of this one. */
  enterFromBelow() {
    const cam = this.cameras.main;
    cam.fadeOut(200, 10, 6, 18);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      cam.fadeIn(200, 10, 6, 18);
      this.actor = { x: FIELD.laneX, y: 1000, pose: 'curled', dir: 1 };
      this.tweens.add({ targets: this.actor, y: FIELD.laneStartY, duration: 350, ease: 'Back.easeOut', onComplete: () => this.newBall() });
    });
  }

  /** Climb out of the horde and into the launcher. */
  crawlOut() {
    this.falls += 1;
    this.updateStats();
    const a = this.actor = { x: this.sim.ball.x, y: 1000, pose: 'walk', dir: 1 };
    this.tweens.chain({
      targets: a,
      tweens: [
        { y: 940, duration: 250, delay: 500 },
        { x: FIELD.laneX, duration: 650 },
        { y: FIELD.laneStartY, duration: 200, onComplete: () => { a.pose = 'curled'; } },
      ],
      onComplete: () => this.newBall(),
    });
  }

  newBall() {
    this.actor = null;
    this.trail = [];
    this.sim.resetBall();
  }

  // ---------------------------------------------------------------- render

  render(dt) {
    const g = this.gfx;
    const { bumpers, slings } = this.table;
    const now = this.time.now / 1000;
    g.clear();

    bumpers.forEach((b, i) => {
      const f = this.flash.bumper[i] || 0;
      g.fillStyle(COLORS.bumper, 0.2 + 0.5 * f).fillCircle(b.x, b.y, b.r + 2 + 6 * f);
      g.lineStyle(4, f > 0.5 ? 0xffffff : COLORS.bumper, 1).strokeCircle(b.x, b.y, b.r - 2);
      g.fillStyle(COLORS.bumper, 1).fillCircle(b.x, b.y, b.r * 0.35);
    });
    slings.forEach((s, i) => {
      g.lineStyle(8, (this.flash.sling[i] || 0) > 0.4 ? 0xffffff : COLORS.sling, 1).lineBetween(s.ax, s.ay, s.bx, s.by);
    });

    // Plunger.
    const py = FIELD.laneStartY + PHYS.ballR + this.charge * PLUNGER_TRAVEL;
    g.fillStyle(COLORS.platform, 1).fillRect(FIELD.laneX - 14, py, 28, 5);
    g.lineStyle(3, COLORS.platform, 0.6).lineBetween(FIELD.laneX, py, FIELD.laneX, 960);

    for (const f of this.sim.flippers) this.drawFlipper(g, f);
    this.drawDemon(g, dt, now);
    this.drawHorde(g, now);
  }

  drawFlipper(g, { pivot: a, tip: b }) {
    const { r0, r1 } = FLIPPER;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    g.fillStyle(COLORS.flipper, 1);
    g.fillPoints([
      { x: a.x + nx * r0, y: a.y + ny * r0 },
      { x: b.x + nx * r1, y: b.y + ny * r1 },
      { x: b.x - nx * r1, y: b.y - ny * r1 },
      { x: a.x - nx * r0, y: a.y - ny * r0 },
    ], true);
    g.fillCircle(a.x, a.y, r0).fillCircle(b.x, b.y, r1);
  }

  drawDemon(g, dt, now) {
    if (this.actor) {
      const { x, y, pose, dir } = this.actor;
      if (pose === 'walk') drawUncurled(g, x, y, COLORS.demon, dir, 'walk', now * 16);
      else drawCurled(g, x, y, PHYS.ballR, COLORS.demon, 0);
      return;
    }
    if (!this.sim.active) return;
    const b = this.sim.ball;
    const y = this.charging ? b.y + this.charge * PLUNGER_TRAVEL : b.y;
    // Bright means the jump is ready; grey means it's spent until a flipper or bumper is hit.
    const color = b.canJump || this.sim.inLane ? COLORS.demon : COLORS.demonSpent;

    this.trail.push({ x: b.x, y });
    if (this.trail.length > 10) this.trail.shift();
    this.trail.forEach((t, i) => g.fillStyle(color, 0.03 * i).fillCircle(t.x, t.y, PHYS.ballR * (i / 10)));

    this.spin += (b.vx / PHYS.ballR) * dt * 0.5;
    if (b.uncurl > 0) drawUncurled(g, b.x, y, COLORS.demon, b.jumpDir, 'leap');
    else drawCurled(g, b.x, y, PHYS.ballR, color, this.spin);
  }

  /** Placeholder horde: a seething mass of horns and eyes. */
  drawHorde(g, now) {
    const y0 = FIELD.hordeY;
    g.fillStyle(COLORS.horde, 1);
    for (let i = 0; i < 12; i++) {
      const x = 160 + i * 16;
      const y = y0 + 14 + Math.sin(now * 3 + i * 1.9) * 7;
      g.fillTriangle(x - 8, y + 2, x - 2, y, x - 8, y - 13);
      g.fillTriangle(x + 8, y + 2, x + 2, y, x + 8, y - 13);
      g.fillCircle(x, y + 8, 11);
    }
    g.fillRect(150, y0 + 24, 195, 40);
    g.fillStyle(0xffc93c, 1);
    for (let i = 0; i < 12; i += 2) {
      const x = 160 + i * 16;
      const y = y0 + 21 + Math.sin(now * 3 + i * 1.9) * 7;
      g.fillCircle(x - 3, y, 1.6).fillCircle(x + 3, y, 1.6);
    }
  }
}
