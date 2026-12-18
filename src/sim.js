// The pinball simulation. No Phaser in here, so tools/playtest.js can run it at full speed.
import { FALL_SPEED, FIELD, FLIPPER, JUMP, PHYS } from './constants.js';
import { closestPointOnSegment, collideCapsule, collideCircle } from './physics.js';

const AIRBORNE = 0.05; // seconds since touching a flipper before a jump counts as "in the air"
const BALL_SAVE = 6; // seconds after arriving in which a drain sends you back up once, unless you've touched a flipper
// A table can carry its own (Easy mode): { seconds, untilFlip: false } keeps it after flipping too.

export class Sim {
  /**
   * `weight` is the climber's ball weight, 1 normal. A heavier ball falls a little faster, and the
   * bumpers, slingshots, flippers and its own jumps throw it less far; a lighter one the opposite.
   */
  constructor(table, { weight = 1 } = {}) {
    this.table = table;
    this.weight = weight;
    this.gravity = PHYS.gravity * (1 + (weight - 1) * 0.5);
    this.push = 1 / Math.sqrt(weight); // flippers and jumps: a push of the same strength
    this.kick = 1 / weight; // bumpers and slingshots
    this.left = false; // flipper inputs, set by the caller
    this.right = false;
    this.events = [];
    this.acc = 0;
    this.active = true; // false while a scripted scene moves the demon
    this.flippers = [
      { side: 1, pivot: table.pivots[0] },
      { side: -1, pivot: table.pivots[1] },
    ].map((f) => ({ ...f, angle: FLIPPER.restAngle, tvx: 0, tvy: 0, tip: tipOf(f, FLIPPER.restAngle) }));
    this.door = table.door ? { angle: table.door.closed, spin: 0, isOpen: false, timer: 0 } : null;
    this.targets = (table.targets || []).map(() => ({ up: true, timer: 0 }));
    this.gates = (table.gates || []).map(() => ({ open: false, swing: 0 })); // swing 0 shut, 1 wide open
    this.crystal = table.crystal ? { ...table.crystal, taken: false } : null; // one per table, once per run
    this.maxJumps = 1; // air-jumps per airtime; worn items can raise it
    this.arrive();
  }

  /** Start at the table's usual entrance: the launcher, or popping up out of a drain. */
  arrive({ save = true } = {}) {
    if (this.table.lane) this.spawn({ x: FIELD.laneX, y: FIELD.laneStartY });
    else this.spawn({ ...this.table.entry, canJump: true, save: save ? this.table.ballSave?.seconds ?? BALL_SAVE : 0 });
  }

  /** Drop in through the ceiling. No jump until a flipper or bumper gives you one. */
  fallIn(x) {
    const [a, b] = this.table.hatch;
    this.spawn({ x: Math.max(a + 15, Math.min(b - 15, x)), y: FIELD.top + 18, vy: FALL_SPEED });
  }

  spawn({ x, y, vx = 0, vy = 0, canJump = false, save = 0 }) {
    this.ball = { x, y, vx, vy, r: PHYS.ballR, canJump, spareJumps: canJump ? this.maxJumps - 1 : 0, sinceFlipper: 1, uncurl: 0, still: 0 };
    this.save = save;
    this.active = true;
  }

  get inLane() {
    return Boolean(this.table.lane) && this.ball.x > FIELD.laneWall && this.ball.y > 300;
  }

  get readyToLaunch() {
    return this.active && this.inLane && this.ball.y > FIELD.laneStartY - 25 && Math.abs(this.ball.vy) < 60;
  }

  launch(charge) {
    if (!this.readyToLaunch) return false;
    this.ball.vy = -(PHYS.launchMin + (PHYS.launchMax - PHYS.launchMin) * charge);
    this.recharge(this.ball);
    this.emit('launch', charge);
    return true;
  }

  /** Air-jump: dir is -1 (left) or 1 (right). One per airtime; flippers and bumpers recharge it. */
  jump(dir) {
    const b = this.ball;
    if (!this.active || this.inLane || !b.canJump || b.sinceFlipper < AIRBORNE) return false;
    b.vx = dir * Math.max(JUMP.side * this.push, dir * b.vx + JUMP.boost * this.push);
    b.vy = Math.min(b.vy, -JUMP.up * this.push);
    if (b.spareJumps > 0) b.spareJumps -= 1;
    else b.canJump = false;
    b.uncurl = JUMP.uncurl;
    b.jumpDir = dir;
    this.emit('jump', dir);
    return true;
  }

  /** Flippers, bumpers and slingshots give back every air-jump. */
  recharge(b) {
    b.canJump = true;
    b.spareJumps = this.maxJumps - 1;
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
    if (this.door) this.stepDoor(h);
    this.stepTargets(h);
    if (!this.active) return;

    const b = this.ball;
    b.sinceFlipper += h;
    for (const f of this.flippers) f.hitCool = Math.max(0, (f.hitCool ?? 0) - h);
    this.save = Math.max(0, this.save - h);
    b.uncurl = Math.max(0, b.uncurl - h);
    b.vy += this.gravity * h;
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
    const { drainY } = this.table;
    if (b.y > drainY && this.save > 0) {
      this.arrive({ save: false });
      this.emit('saved');
      return;
    }
    if (b.y > drainY || b.y < -60 || b.x < -50 || b.x > 600) {
      this.active = false;
      this.emit(b.y > drainY ? 'drain' : 'escaped');
    }
  }

  /** The door stays shut until the ball hits it, then shuts itself after a while. */
  stepDoor(h) {
    const d = this.door;
    const t = this.table.door;
    if (d.isOpen) {
      d.timer -= h;
      if (d.timer <= 0) this.setDoor(false);
    }
    const before = d.angle;
    const target = d.isOpen ? t.open : t.closed;
    const turn = t.speed * h;
    d.angle += Math.max(-turn, Math.min(turn, target - d.angle));
    d.spin = (d.angle - before) / h;
  }

  /** Dropped targets pop back up after a while, once the ball is out of the way. */
  stepTargets(h) {
    this.targets.forEach((t, i) => {
      if (t.up) return;
      t.timer -= h;
      const w = this.table.targets[i];
      const b = this.ball;
      const c = closestPointOnSegment(b.x, b.y, w.ax, w.ay, w.bx, w.by);
      const inTheWay = this.active && Math.hypot(b.x - c.x, b.y - c.y) < b.r + w.r + 6;
      if (t.timer <= 0 && !inTheWay) {
        t.up = true;
        this.emit('targetUp', i);
        // A target popping back up shuts the gate behind it again.
        (this.table.gates || []).forEach((gt, j) => {
          if (gt.targets.includes(i) && this.gates[j].open) {
            this.gates[j].open = false;
            this.emit('gate', { i: j, open: false });
          }
        });
      }
    });
    for (const g of this.gates) g.swing = Math.max(0, Math.min(1, g.swing + (g.open ? 4 : -4) * h));
  }

  setDoor(isOpen) {
    this.door.isOpen = isOpen;
    this.door.timer = isOpen ? this.table.door.openFor : 0;
    this.emit('door', isOpen);
  }

  get doorTip() {
    const t = this.table.door;
    return { x: t.x + Math.cos(this.door.angle) * t.len, y: t.y + Math.sin(this.door.angle) * t.len };
  }

  collide(b) {
    const { walls, slings, bumpers, platform: p } = this.table;

    // Touching the platform from above is a landing. A platform with dir 0 is open on both sides.
    const onPlatform = p.dir ? (b.x - p.openX) * p.dir > 0 : b.x > p.ax && b.x < p.bx;
    if (collideCapsule(b, p.ax, p.y, p.bx, p.y, p.r, p.r, 0.3) > 0 && b.y < p.y - p.r && onPlatform) {
      this.active = false;
      b.vx = b.vy = 0;
      this.emit('landed');
      return;
    }

    if (this.door) {
      const t = this.table.door;
      const tip = this.doorTip;
      const { spin } = this.door;
      const hit = collideCapsule(b, t.x, t.y, tip.x, tip.y, t.r, t.r, 0.3,
        (u) => ({ x: -(tip.y - t.y) * spin * u, y: (tip.x - t.x) * spin * u }));
      if (hit > 0 && !this.door.isOpen) this.setDoor(true);
    }

    const k = this.crystal;
    if (k && !k.taken && Math.hypot(b.x - k.x, b.y - k.y) < k.r + b.r) {
      k.taken = true;
      this.emit('crystal');
    }

    // A shut gate leaf stops the ball. Hit it with both targets on its side down and it swings open.
    (this.table.gates || []).forEach((gt, i) => {
      const state = this.gates[i];
      if (state.open) return;
      if (collideCapsule(b, gt.x, gt.ay, gt.x, gt.by, gt.r, gt.r, 0.4) > 0 && gt.targets.every((t) => !this.targets[t].up)) {
        state.open = true;
        this.emit('gate', { i, open: true });
      }
    });

    // Drop targets stand in vertical columns. Uncurled, the demon is taller than the ball,
    // so it reaches further up and down a column than the ball does.
    const reach = b.uncurl > 0 ? this.table.jumpReach ?? 0 : 0; // jumpReach is for vertical targets only
    this.targets.forEach((t, i) => {
      if (!t.up) return;
      const w = this.table.targets[i];
      if (collideCapsule(b, w.ax, w.ay - reach, w.bx, w.by + reach, w.r, w.r, 0.5) > 40) {
        t.up = false;
        t.timer = this.table.targetReset;
        this.emit('target', i);
      }
    });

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
        b.vx += s.nx * PHYS.slingKick * this.kick;
        b.vy += s.ny * PHYS.slingKick * this.kick;
        this.recharge(b);
        this.emit('sling', i);
      }
    });

    for (const f of this.flippers) {
      const hit = collideCapsule(b, f.pivot.x, f.pivot.y, f.tip.x, f.tip.y, FLIPPER.r0, FLIPPER.r1, 0.25,
        (t) => ({ x: f.tvx * t * this.push, y: f.tvy * t * this.push }));
      if (hit > 0) {
        // A real hit: a swing, or a ball arriving fast. Not a ball resting in the cradle.
        const swinging = Math.hypot(f.tvx, f.tvy) > 50;
        if (hit > 300 && (swinging || b.sinceFlipper > 0.15) && !(f.hitCool > 0)) {
          f.hitCool = 0.2;
          this.emit('flipperHit', hit);
        }
        this.recharge(b);
        b.sinceFlipper = 0;
        if (this.table.ballSave?.untilFlip !== false) this.save = 0;
      }
    }

    bumpers.forEach((c, i) => {
      if (collideCircle(b, c.x, c.y, c.r, 0.9, PHYS.bumperKick * this.kick) > 0) {
        this.recharge(b);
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
    b.vx = b.x < this.table.centerX ? 200 : -200;
    this.emit('unstick');
  }
}

function tipOf(f, angle) {
  return {
    x: f.pivot.x + f.side * Math.cos(angle) * FLIPPER.length,
    y: f.pivot.y + Math.sin(angle) * FLIPPER.length,
  };
}
