// The pinball simulation. No Phaser in here, so tools/playtest.js can run it at full speed.
import { FIELD, FLIPPER, JUMP, PHYS } from './constants.js';
import { collideCapsule, collideCircle } from './physics.js';

const AIRBORNE = 0.05; // seconds since touching a flipper before a jump counts as "in the air"

export class Sim {
  constructor(table) {
    this.table = table;
    this.left = false; // flipper inputs, set by the caller
    this.right = false;
    this.events = [];
    this.acc = 0;
    this.active = true; // false while a scripted scene moves the demon
    this.flippers = [
      { side: 1, pivot: FLIPPER.leftPivot },
      { side: -1, pivot: FLIPPER.rightPivot },
    ].map((f) => ({ ...f, angle: FLIPPER.restAngle, tvx: 0, tvy: 0, tip: tipOf(f, FLIPPER.restAngle) }));
    this.resetBall();
  }

  resetBall() {
    this.ball = {
      x: FIELD.laneX, y: FIELD.laneStartY, vx: 0, vy: 0, r: PHYS.ballR,
      canJump: false, sinceFlipper: 1, uncurl: 0, still: 0,
    };
    this.active = true;
  }

  get inLane() {
    return this.ball.x > FIELD.laneWall;
  }

  get readyToLaunch() {
    return this.active && this.inLane && this.ball.y > FIELD.laneStartY - 25 && Math.abs(this.ball.vy) < 60;
  }

  launch(charge) {
    if (!this.readyToLaunch) return false;
    this.ball.vy = -(PHYS.launchMin + (PHYS.launchMax - PHYS.launchMin) * charge);
    this.ball.canJump = true;
    this.emit('launch', charge);
    return true;
  }

  /** Air-jump: dir is -1 (left) or 1 (right). One per airtime; flippers and bumpers recharge it. */
  jump(dir) {
    const b = this.ball;
    if (!this.active || this.inLane || !b.canJump || b.sinceFlipper < AIRBORNE) return false;
    b.vx = dir * Math.max(JUMP.side, dir * b.vx + JUMP.boost);
    b.vy = Math.min(b.vy, -JUMP.up);
    b.canJump = false;
    b.uncurl = JUMP.uncurl;
    b.jumpDir = dir;
    this.emit('jump', dir);
    return true;
  }

  emit(type, value) {
    this.events.push({ type, value });
  }

  /** Advance by dt seconds and return what happened. */
  update(dt) {
    this.acc += dt;
    while (this.acc >= PHYS.step) {
      this.acc -= PHYS.step;
      this.step(PHYS.step);
    }
    const out = this.events;
    this.events = [];
    return out;
  }

  step(h) {
    for (const f of this.flippers) {
      const up = f.side === 1 ? this.left : this.right;
      f.angle = up
        ? Math.max(FLIPPER.upAngle, f.angle - FLIPPER.upSpeed * h)
        : Math.min(FLIPPER.restAngle, f.angle + FLIPPER.downSpeed * h);
      const tip = tipOf(f, f.angle);
      f.tvx = (tip.x - f.tip.x) / h;
      f.tvy = (tip.y - f.tip.y) / h;
      f.tip = tip;
    }
    if (!this.active) return;

    const b = this.ball;
    b.sinceFlipper += h;
    b.uncurl = Math.max(0, b.uncurl - h);
    b.vy += PHYS.gravity * h;
    b.x += b.vx * h;
    b.y += b.vy * h;
    this.collide(b);
    if (!this.active) return;

    const speed = Math.hypot(b.vx, b.vy);
    if (speed > PHYS.maxSpeed) {
      b.vx *= PHYS.maxSpeed / speed;
      b.vy *= PHYS.maxSpeed / speed;
    }
    this.unstick(b, speed, h);
    if (b.y > FIELD.drainY || b.y < -60 || b.x < -50 || b.x > 600) {
      this.active = false;
      this.emit(b.y > FIELD.drainY ? 'drain' : 'escaped');
    }
  }

  collide(b) {
    const { walls, slings, bumpers, platform: p } = this.table;

    // Touching the platform from above is a landing.
    if (collideCapsule(b, p.ax, p.ay, p.bx, p.by, p.r, p.r, 0.3) > 0 && b.y < p.ay - p.r && b.x > p.ax) {
      this.active = false;
      b.vx = b.vy = 0;
      this.emit('landed');
      return;
    }

    for (const w of walls) {
      if (w.oneWay) {
        const side = (b.x - w.ax) * w.nx + (b.y - w.ay) * w.ny;
        if (side < 0 || b.vx * w.nx + b.vy * w.ny > 0) continue;
      }
      const hit = collideCapsule(b, w.ax, w.ay, w.bx, w.by, w.r, w.r, PHYS.wallBounce);
      if (hit > 350) this.emit('wall');
    }

    slings.forEach((s, i) => {
      const hit = collideCapsule(b, s.ax, s.ay, s.bx, s.by, 4, 4, 0.5);
      const side = (b.x - s.ax) * s.nx + (b.y - s.ay) * s.ny;
      if (hit > 60 && side > 0) {
        b.vx += s.nx * PHYS.slingKick;
        b.vy += s.ny * PHYS.slingKick;
        b.canJump = true;
        this.emit('sling', i);
      }
    });

    for (const f of this.flippers) {
      const hit = collideCapsule(b, f.pivot.x, f.pivot.y, f.tip.x, f.tip.y, FLIPPER.r0, FLIPPER.r1, 0.25,
        (t) => ({ x: f.tvx * t, y: f.tvy * t }));
      if (hit > 0) {
        b.canJump = true;
        b.sinceFlipper = 0;
      }
    }

    bumpers.forEach((c, i) => {
      if (collideCircle(b, c.x, c.y, c.r, 0.9, PHYS.bumperKick) > 0) {
        b.canJump = true;
        this.emit('bumper', i);
      }
    });
  }

  /** A ball that has come to rest somewhere it can't be played gets a kick. */
  unstick(b, speed, h) {
    const cradled = this.left || this.right;
    b.still = speed < 25 && !this.inLane && !cradled ? b.still + h : 0;
    if (b.still < 2) return;
    b.still = 0;
    b.vy = -500;
    b.vx = b.x < FIELD.centerX ? 200 : -200;
    this.emit('unstick');
  }
}

function tipOf(f, angle) {
  return {
    x: f.pivot.x + f.side * Math.cos(angle) * FLIPPER.length,
    y: f.pivot.y + Math.sin(angle) * FLIPPER.length,
  };
}
