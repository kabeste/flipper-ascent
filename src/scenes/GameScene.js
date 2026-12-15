import Phaser from 'phaser';
import { VIEW_W, VIEW_H, HUD_H, TABLE_H, TABLE_GAP, FIELD, PHYS, COLORS } from '../constants.js';
import { Sim } from '../sim.js';
import { buildRun } from '../run.js';
import { TableView, PLUNGER_TRAVEL } from '../tableView.js';
import { drawAngel, drawCurled, drawUncurled } from '../demon.js';
import { drawHorde } from '../horde.js';
import { sfx, toggleMute, unlockAudio } from '../sfx.js';
import { addBloom, addKeysButton, FONT, onSpaceTap } from '../ui.js';
import { Controls } from '../controls.js';

const LIVES = 3;
const STAND = 26; // height of the standing demon's middle above its feet
const CRAWL_X = 450; // the gap between the horde and the launch lane
const STACK = TABLE_H + TABLE_GAP; // distance from one table to the next
const GONE = { x: 0, y: 5000, pose: 'curled', dir: 1 };

/** World position of table i: each sits above the last. */
const offsetOf = (i) => -i * STACK;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    // A new climb every time: the generated tables change from run to run.
    this.tables = buildRun();
    this.views = this.tables.map((table, i) => new TableView(this, new Sim(table), offsetOf(i)));
    this.current = 0;
    this.highest = 0;
    this.charge = 0;
    this.charging = false;
    this.spin = 0;
    this.actor = null; // the demon during automatic scenes, in the current table's coordinates
    this.trail = [];
    this.lives = LIVES;
    this.isOver = false;
    this.surge = 0; // how worked up the horde is, 0 to 1

    this.cameras.main.setScroll(0, -HUD_H);
    addBloom(this);
    this.tables.slice(1).forEach((to, i) => this.drawPipe(this.tables[i], to, offsetOf(i)));
    this.demonGfx = this.add.graphics();
    this.hordeGfx = this.add.graphics();
    this.createHud();
    this.setupInput();
    this.enter(0, (sim) => sim.arrive());
  }

  get view() {
    return this.views[this.current];
  }

  get sim() {
    return this.view.sim;
  }

  get table() {
    return this.view.table;
  }

  // ---------------------------------------------------------------- setup

  /** The way up between two tables, from one's exit shaft to where the next one lets you in. */
  pipePath(from, to) {
    return [
      { x: from.platform.shaftX, y: -20 },
      { x: from.platform.shaftX, y: -55 },
      { x: to.entry.x, y: -TABLE_GAP + 65 },
      { x: to.entry.x, y: -TABLE_GAP + 10 },
    ];
  }

  drawPipe(from, to, offsetY) {
    const path = this.pipePath(from, to);
    const g = this.add.graphics({ y: offsetY });
    for (const [w, c] of [[50, from.theme.wallDim], [44, from.theme.wall], [39, COLORS.bg]]) {
      g.lineStyle(w, c, 1).fillStyle(c, 1);
      for (let i = 1; i < path.length; i++) {
        g.lineBetween(path[i - 1].x, path[i - 1].y, path[i].x, path[i].y);
        if (i < path.length - 1) g.fillCircle(path[i].x, path[i].y, w / 2);
      }
    }
  }

  createHud() {
    const bar = this.add.graphics().setScrollFactor(0).setDepth(10);
    bar.fillStyle(0x07040d, 1).fillRect(0, 0, VIEW_W, HUD_H);
    bar.lineStyle(2, COLORS.hudLine, 1).lineBetween(0, HUD_H - 1, VIEW_W, HUD_H - 1);
    const text = (x, y, str, size, color) => this.add.text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color })
      .setScrollFactor(0).setDepth(11);
    this.hudTable = text(16, 12, '', 24, '#ffffff');
    addKeysButton(this, VIEW_W / 2, 40, { fixed: true });
    this.hudLives = this.add.graphics().setScrollFactor(0).setDepth(11);
  }

  updateHud() {
    this.hudTable.setText(this.table.name.toUpperCase()).setColor(this.table.theme.title);
    this.hudLives.clear();
    for (let i = 0; i < LIVES; i++) {
      const color = i < this.lives ? COLORS.demon : COLORS.lifeLost;
      drawCurled(this.hudLives, VIEW_W - 28 - (LIVES - 1 - i) * 34, 29, 11, color, 0);
    }
  }

  setupInput() {
    const K = Phaser.Input.Keyboard.KeyCodes;
    // addKeys also stops the browser acting on these (Space scrolls, / opens Firefox's search).
    this.keys = this.input.keyboard.addKeys({ space: K.SPACE, mute: K.M });
    this.input.keyboard.on('keydown', unlockAudio);
    this.keys.mute.on('down', toggleMute);

    // Flippers and jumps go by key position, so they work on any keyboard layout.
    this.controls = new Controls({
      onPress: (action) => {
        unlockAudio();
        if (!this.scene.isActive()) return; // paused
        if (action === 'jumpLeft') this.sim.jump(-1);
        else if (action === 'jumpRight') this.sim.jump(1);
        else sfx.flipper();
      },
      onLostFocus: () => this.pause(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.controls.destroy());

    this.input.keyboard.on('keydown-P', (event) => {
      if (!event.repeat) this.pause();
    });
    // Keys let go while paused would otherwise still count as held.
    const letGo = () => {
      this.input.keyboard.resetKeys();
      this.controls.releaseAll();
    };
    this.events.on(Phaser.Scenes.Events.RESUME, letGo);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, letGo));

    if (import.meta.env.DEV) {
      // Testing only: R restarts the ball on this table, 1 to 7 jump to a table.
      const goTo = (i) => {
        if (!this.sim.active) return;
        this.enter(i, (sim) => sim.arrive());
        this.cameras.main.setScroll(0, offsetOf(i) - HUD_H);
      };
      this.input.keyboard.on('keydown-R', () => goTo(this.current));
      ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN'].forEach((key, i) => {
        this.input.keyboard.on(`keydown-${key}`, () => goTo(Math.min(i, this.tables.length - 1)));
      });
    }
  }

  pause() {
    if (this.isOver || !this.scene.isActive()) return;
    this.scene.launch('Pause');
    this.scene.pause();
  }

  // ---------------------------------------------------------------- update

  update(_t, deltaMs) {
    const dt = Math.min(deltaMs, 50) / 1000;
    const now = this.time.now / 1000;
    const k = this.keys;
    const { sim } = this;
    sim.left = this.controls.isDown('left');
    sim.right = this.controls.isDown('right');

    if (k.space.isDown && sim.readyToLaunch) {
      this.charging = true;
      this.charge = Math.min(1, this.charge + dt * PHYS.chargeRate);
    } else if (this.charging) {
      sim.launch(this.charge);
      this.charging = false;
      this.charge = 0;
    }

    const { view } = this;
    for (const v of this.views) {
      const events = v.sim.update(dt);
      if (v === view) for (const e of events) this.handle(e);
    }
    for (const v of this.views) v.render(dt, now, v === this.view ? this.charge : 0);
    this.drawDemon(dt, now);
    this.hordeGfx.clear();
    drawHorde(this.hordeGfx, now, { surge: this.surge, prey: this.surge > 0 ? this.actor : null });
  }

  handle({ type, value }) {
    sfx[type]?.(value);
    this.view.hit(type, value);
    if (type === 'landed') this.ascend();
    if (type === 'saved') this.trail = []; // popped back up the entry drain
    if (type === 'drain') {
      if (this.current === 0) this.caught();
      else this.fall();
    }
    if (type === 'escaped') this.sim.arrive(); // should never happen; don't strand the player
  }

  // ---------------------------------------------------------------- moving between tables

  /** Make table i the one in play. `place` puts the ball on it. */
  enter(i, place) {
    for (const { sim } of this.views) {
      sim.active = false;
      sim.left = sim.right = false;
    }
    this.current = i;
    this.highest = Math.max(this.highest, i);
    this.actor = null;
    this.trail = [];
    this.charge = 0;
    this.charging = false;
    place(this.sim);
    this.updateHud();
  }

  slideCameraTo(i, duration, delay = 0) {
    this.tweens.add({ targets: this.cameras.main, scrollY: offsetOf(i) - HUD_H, duration, delay, ease: 'Sine.easeInOut' });
  }

  /** Uncurl on the platform, walk into the shaft, curl up and fire through the pipe. */
  ascend() {
    const p = this.table.platform;
    const floor = p.y - p.r;
    const next = this.current + 1;
    if (next >= this.tables.length) {
      this.redeem();
      return;
    }
    const a = this.actor = { x: this.sim.ball.x, y: floor - PHYS.ballR, pose: 'curled', dir: p.dir };
    const ride = this.pipePath(this.table, this.tables[next]);
    this.tweens.chain({
      targets: a,
      tweens: [
        { y: floor - STAND, duration: 120, delay: 250, onStart: () => { a.pose = 'walk'; } },
        { x: p.shaftX, duration: 800, delay: 150 },
        { y: floor - PHYS.ballR, duration: 120, onComplete: () => { a.pose = 'curled'; } },
        {
          ...ride[0],
          duration: 260,
          delay: 250,
          ease: 'Quad.easeIn',
          onStart: () => {
            sfx.launch(1);
            this.slideCameraTo(next, 750, 120);
          },
        },
        ...ride.slice(1).map((point, i) => ({ ...point, duration: i === 1 ? 380 : 70 })),
      ],
      onComplete: () => this.enter(next, (sim) => sim.arrive()),
    });
  }

  /** Through the gate: stand up, burst into light, and float off the top as an angel. */
  redeem() {
    const p = this.table.platform;
    const floor = p.y - p.r;
    const a = this.actor = { x: this.sim.ball.x, y: floor - PHYS.ballR, pose: 'curled', dir: 1, glow: 0 };
    this.tweens.chain({
      targets: a,
      tweens: [
        { x: (p.ax + p.bx) / 2, y: floor - STAND, duration: 300, delay: 250, onStart: () => { a.pose = 'stand'; } },
        { glow: 1, duration: 500, ease: 'Quad.easeIn', onStart: () => sfx.ascend() },
        { glow: 0, duration: 700, onStart: () => { a.pose = 'angel'; } },
        { y: -HUD_H - 80, duration: 2600, ease: 'Sine.easeIn' },
      ],
      onComplete: () => this.finish('YOU REACHED HEAVEN', 'The horde will have to wait.', '#bfe8ff', 'play again'),
    });
  }

  /** Drained from a higher table: drop through the ceiling of the one below. */
  fall() {
    const below = this.current - 1;
    const [left, right] = this.tables[below].hatch;
    const x = Phaser.Math.Clamp(this.sim.ball.x, left + 15, right - 15);
    const a = this.actor = { x: this.sim.ball.x, y: this.sim.ball.y, pose: 'curled', dir: 1 };
    this.slideCameraTo(below, 600);
    this.tweens.add({
      targets: a,
      x,
      y: STACK + FIELD.top + 18,
      duration: 600,
      ease: 'Sine.easeIn',
      onComplete: () => this.enter(below, (sim) => sim.fallIn(x)),
    });
  }

  // ---------------------------------------------------------------- the horde

  /** The horde hoists the demon up on its arms, then drags it under. */
  caught() {
    this.lives -= 1;
    const a = this.actor = { x: Phaser.Math.Clamp(this.sim.ball.x, 45, 420), y: FIELD.hordeY + 5, pose: 'leap', dir: 1 };
    this.tweens.add({ targets: this, surge: 1, duration: 160, ease: 'Quad.easeOut' });
    this.cameras.main.shake(260, 0.006);
    this.tweens.chain({
      targets: a,
      tweens: [
        { y: FIELD.hordeY - 48, duration: 220, ease: 'Quad.easeOut' },
        { x: a.x + 5, duration: 45, yoyo: true, repeat: 4, onComplete: () => this.updateHud() },
        { y: 1010, duration: 320, ease: 'Quad.easeIn' },
      ],
      onComplete: () => {
        this.tweens.add({ targets: this, surge: 0, duration: 300 });
        if (this.lives > 0) this.crawlOut();
        else this.gameOver();
      },
    });
  }

  /** Struggle along under the horde, climb out of the gap and get into the launcher. */
  crawlOut() {
    const a = this.actor = { x: this.actor.x, y: 1010, pose: 'walk', dir: 1 };
    this.tweens.chain({
      targets: a,
      tweens: [
        { x: CRAWL_X, duration: 500 },
        { y: 930, duration: 350, ease: 'Back.easeOut' },
        { x: FIELD.laneX, duration: 250, delay: 100 },
        { y: FIELD.laneStartY, duration: 200, onComplete: () => { a.pose = 'curled'; } },
      ],
      onComplete: () => this.enter(0, (sim) => sim.arrive()),
    });
  }

  gameOver() {
    sfx.gameOver();
    const line = this.highest === 0 ? 'You never left Hell.' : `You climbed as high as ${this.tables[this.highest].name}.`;
    this.finish('THE HORDE KEEPS YOU', line, '#ff6b81');
  }

  /** End of the run, won or lost. */
  finish(title, line, color, again = 'try again') {
    this.isOver = true;
    this.actor = GONE;
    const cx = VIEW_W / 2;
    const text = (y, str, size, c) => this.add.text(cx, y, str, { fontFamily: FONT, fontSize: `${size}px`, color: c }).setOrigin(0.5);
    const overlay = this.add.container(0, 0, [
      this.add.rectangle(cx, VIEW_H / 2, VIEW_W, VIEW_H, COLORS.bg, 0.82),
      text(430, title, 36, color),
      text(490, line, 22, '#e9dcff'),
      text(590, `Press Space to ${again}`, 24, '#ffffff'),
    ]).setScrollFactor(0, 0, true).setDepth(20).setAlpha(0);
    this.tweens.add({
      targets: overlay,
      alpha: 1,
      duration: 500,
      onComplete: () => onSpaceTap(this, () => this.scene.restart()),
    });
  }

  // ---------------------------------------------------------------- the demon

  drawDemon(dt, now) {
    const g = this.demonGfx;
    g.clear();
    g.y = this.view.offsetY;
    if (this.actor) {
      const { x, y, pose, dir, glow } = this.actor;
      if (pose === 'curled') drawCurled(g, x, y, PHYS.ballR, COLORS.demon, 0);
      else if (pose === 'angel') drawAngel(g, x, y, dir, now);
      else drawUncurled(g, x, y, COLORS.demon, dir, pose, pose === 'stand' ? 0 : now * 16);
      if (glow) g.fillStyle(0xffffff, glow * 0.9).fillCircle(x, y - 6, 14 + glow * 40);
      return;
    }
    const { sim } = this;
    if (!sim.active) return;
    const b = sim.ball;
    const y = this.charging ? b.y + this.charge * PLUNGER_TRAVEL : b.y;
    // Crimson means the jump is ready; grey means it's spent until a flipper or bumper is hit.
    const color = b.canJump || sim.inLane ? COLORS.demon : COLORS.demonSpent;

    this.trail.push({ x: b.x, y });
    if (this.trail.length > 10) this.trail.shift();
    this.trail.forEach((t, i) => g.fillStyle(color, 0.03 * i).fillCircle(t.x, t.y, PHYS.ballR * (i / 10)));

    this.spin += (b.vx / PHYS.ballR) * dt * 0.5;
    if (b.uncurl > 0) drawUncurled(g, b.x, y, COLORS.demon, b.jumpDir, 'leap');
    else drawCurled(g, b.x, y, PHYS.ballR, color, this.spin);
  }
}
