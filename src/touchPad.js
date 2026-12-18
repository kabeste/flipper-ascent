// Touch controls for the game, shown while the player is using touch (see touch.js).
//
// - Hold the left or right half of the screen: that flipper.
// - The two circles in the bottom corners: jump left or right.
// - With the ball waiting in the launch lane, put a finger on the lane, pull down and let go:
//   the further the pull, the harder the launch, like the plunger.
// - The hourglass at the bottom, only while one is worn and ready: slow time.
// - Pause and mute in the middle of the top bar.
//
// Several fingers at once are fine: each keeps the job it started with until it lifts.
import Phaser from 'phaser';
import { VIEW_W, HUD_H, FIELD, COLORS } from './constants.js';
import { isTouch, onTouchChange } from './touch.js';
import { hourglass, jump, mute, pause } from './scenes/KeysScene.js';
import { isMuted } from './sfx.js';

const PULL = 150; // px of pull for a full-strength launch
const BUTTONS = {
  jumpLeft: { x: 62, y: 962, r: 36 },
  jumpRight: { x: 418, y: 962, r: 36 },
  slow: { x: 240, y: 1008, r: 24 },
  pause: { x: 244, y: 61, r: 22 },
  mute: { x: 296, y: 61, r: 22 },
};
const SLACK = 10; // a near miss on a button still counts
const LANE_ARROW = { x: FIELD.laneX, y: HUD_H + FIELD.laneStartY - 70 };

export class TouchPad {
  /**
   * `onPress(action)` runs once when a finger starts a flipper, jump or slow-time press, like a
   * key going down. `ready()` says whether the ball waits in the launch lane, and `canSlow()`
   * whether an hourglass is worn and ready.
   */
  constructor(scene, { onPress, onPause, onMute, ready, canSlow }) {
    this.scene = scene;
    this.handlers = { onPress, onPause, onMute, ready, canSlow };
    this.fingers = new Map(); // pointer id -> { role, y0, pull }
    this.flash = {}; // role -> seconds of pressed look left

    // Fixed to the screen, above the table and its HUD.
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(13);
    this.icons = scene.add.graphics().setScrollFactor(0).setDepth(13);
    this.hud = scene.add.graphics().setScrollFactor(0).setDepth(12);

    const input = scene.input;
    const on = (event, fn) => {
      input.on(event, fn, this);
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => input.off(event, fn, this));
    };
    on(Phaser.Input.Events.POINTER_DOWN, this.down);
    on(Phaser.Input.Events.POINTER_MOVE, this.move);
    on(Phaser.Input.Events.POINTER_UP, this.up);
    on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.up);
    on(Phaser.Input.Events.GAME_OUT, this.releaseAll);
    onTouchChange(scene, () => this.releaseAll());
  }

  get shown() {
    return isTouch();
  }

  isDown(role) {
    for (const f of this.fingers.values()) if (f.role === role) return true;
    return false;
  }

  /** How far the launch lane is pulled, 0 to 1, or null when no finger is on it. */
  get pull() {
    for (const f of this.fingers.values()) if (f.role === 'plunger') return f.pull;
    return null;
  }

  releaseAll() {
    this.fingers.clear();
  }

  roleAt(x, y) {
    for (const [role, b] of Object.entries(BUTTONS)) {
      if (role === 'slow' && !this.handlers.canSlow()) continue;
      if (Math.hypot(x - b.x, y - b.y) <= b.r + SLACK) return role;
    }
    if (y < HUD_H) return null;
    if (x >= FIELD.laneWall && this.handlers.ready()) return 'plunger';
    return x < VIEW_W / 2 ? 'left' : 'right';
  }

  down(p) {
    if (!this.shown) return;
    const role = this.roleAt(p.x, p.y);
    if (!role) return;
    this.fingers.set(p.id, { role, y0: p.y, pull: 0 });
    this.flash[role] = 0.15;
    if (role === 'pause') this.handlers.onPause();
    else if (role === 'mute') this.handlers.onMute();
    else if (role !== 'plunger') this.handlers.onPress(role);
  }

  move(p) {
    const f = this.fingers.get(p.id);
    if (f?.role === 'plunger') f.pull = Phaser.Math.Clamp((p.y - f.y0) / PULL, 0, 1);
  }

  up(p) {
    this.fingers.delete(p.id);
  }

  /** Redraws the buttons; call once a frame. */
  draw(dt, now) {
    const { gfx, icons, hud } = this;
    gfx.clear();
    icons.clear();
    hud.clear();
    if (!this.shown) return;
    for (const role of Object.keys(this.flash)) this.flash[role] = Math.max(0, this.flash[role] - dt);
    const lit = (role) => this.isDown(role) || this.flash[role] > 0;

    const circle = (role, color) => {
      const b = BUTTONS[role];
      const on = lit(role);
      gfx.fillStyle(color, on ? 0.45 : 0.16).fillCircle(b.x, b.y, b.r);
      gfx.lineStyle(2, color, on ? 1 : 0.6).strokeCircle(b.x, b.y, b.r);
    };
    // Jumps: a circle in each bottom corner with the jump arrow, drawn twice the keyboard's size.
    for (const [role, dir] of [['jumpLeft', -1], ['jumpRight', 1]]) {
      circle(role, 0xff6b81);
      const b = BUTTONS[role];
      icons.save();
      icons.translateCanvas(b.x, b.y).scaleCanvas(1.8, 1.8);
      jump(icons, 0, 0, dir);
      icons.restore();
    }
    if (this.handlers.canSlow()) {
      circle('slow', 0x7fe8ff);
      const b = BUTTONS.slow;
      hourglass(icons, b.x, b.y);
    }
    // Pause and mute in the top bar's lower row, clear of the table's name.
    for (const role of ['pause', 'mute']) {
      const b = BUTTONS[role];
      hud.fillStyle(0x07040d, 1).fillRoundedRect(b.x - b.r, b.y - 14, b.r * 2, 28, 6);
      hud.lineStyle(lit(role) ? 2 : 1, COLORS.titlePurple, 1).strokeRoundedRect(b.x - b.r, b.y - 14, b.r * 2, 28, 6);
    }
    pause(icons, BUTTONS.pause.x, BUTTONS.pause.y);
    if (isMuted()) mute(icons, BUTTONS.mute.x, BUTTONS.mute.y);
    else speaker(icons, BUTTONS.mute.x, BUTTONS.mute.y);

    // The ball waits in the lane: chevrons point the way to pull.
    if (this.handlers.ready() && this.pull === null) {
      const a = 0.35 + 0.35 * Math.sin(now * 5);
      for (let i = 0; i < 3; i++) {
        const y = LANE_ARROW.y - 40 + i * 14;
        icons.lineStyle(3, COLORS.platform, a).strokePoints([{ x: LANE_ARROW.x - 8, y }, { x: LANE_ARROW.x, y: y + 8 }, { x: LANE_ARROW.x + 8, y }]);
      }
    }
  }
}

/** A speaker with sound coming out: sound on (the crossed one, mute(), is sound off). */
function speaker(g, x, y) {
  const c = COLORS.titlePurple;
  g.fillStyle(c, 1).fillRect(x - 7, y - 3, 4, 7).fillTriangle(x - 4, y, x + 2, y - 7, x + 2, y + 7);
  g.lineStyle(1.5, c, 1);
  g.beginPath().arc(x + 3, y, 4, -0.9, 0.9).strokePath();
  g.beginPath().arc(x + 3, y, 8, -0.9, 0.9).strokePath();
}
