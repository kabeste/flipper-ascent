// Draws one table: the fixed parts once, and the moving parts every frame.
import { COLORS, FIELD, FLIPPER, PHYS, TABLE_H } from './constants.js';
import { ART_SCALE, addSprite, artFor, faceLeft, spec } from './art.js';
import { exitSide } from './tables.js';
import { Plunger } from './plunger.js';

export const PLUNGER_TRAVEL = 45;
export const EXIT_PAD = 6; // how far the exit launcher's head stands above the floor
const DOOR_WARNING = 5; // seconds of blinking before the door shuts
const GLOW = 0xfff1c4; // the light inside the Firmament's gate
const CRYSTAL = 0x7fe8ff;

/** A soul crystal: a pale blue diamond. */
export function drawCrystal(g, x, y, r, alpha = 1) {
  g.fillStyle(CRYSTAL, alpha * 0.25).fillCircle(x, y, r * 1.6);
  g.fillStyle(CRYSTAL, alpha).fillPoints([{ x, y: y - r * 1.3 }, { x: x + r, y }, { x, y: y + r * 1.3 }, { x: x - r, y }], true);
  g.fillStyle(0xffffff, alpha * 0.8).fillTriangle(x, y - r * 1.3, x + r * 0.45, y - r * 0.1, x - r * 0.2, y - r * 0.1);
}

export class TableView {
  constructor(scene, sim, offsetY) {
    this.sim = sim;
    this.table = sim.table;
    this.offsetY = offsetY; // where this table sits in the stack
    this.flash = { bumper: {}, sling: {}, target: {} };
    // Sprites from the art list where there are any (src/art.js); code drawings where not.
    const art = this.table.art;
    const floor = artFor('table', art);
    // The floor art has its rounded corner top left; mirror it where the table's is top right.
    if (floor) addSprite(scene, floor, FIELD.left, FIELD.top + offsetY).setFlipX(exitSide(this.table) === 'left');
    // The Firmament's stone arch round the gate, behind the gate leaves and the light. It stands
    // in for the peaked roof, so the roof isn't drawn as wall where it's there.
    const archArt = this.table.gates ? artFor('gate-arch', art) : null;
    if (archArt) {
      for (const w of this.table.walls) if (w.roof) w.hidden = true;
      addSprite(scene, archArt, this.table.platform.openX, this.table.platform.y + offsetY);
    }
    const wall = artFor('wall', art);
    if (wall) this.layWalls(scene, wall, artFor('wall-joint', art), offsetY);
    const plate = artFor('platform', art);
    const door = artFor('doorway', art);
    this.drawFixed(scene.add.graphics({ y: offsetY }), !!wall, { plate: !!plate, door: !!door });
    // The exit shaft's launcher, which fires the demon up to the next table. Laid before the
    // plate so its spring hides behind the plate until it pops up.
    this.exitPress = 0; // 1 squeezed flush with the floor, below 0 popping up
    const p = this.table.platform;
    if (p.dir) this.exitPlunger = Plunger.make(scene, p.shaftX, p.y + 1 + offsetY);
    if (plate || door) this.layExit(scene, plate, door, artFor('doorway-front', art), offsetY);
    this.lanePlunger = this.table.lane ? Plunger.make(scene, FIELD.laneX, TABLE_H - 4 + offsetY) : null;
    // The Firmament's gate leaves, hinged at each side and meeting in the middle. Laid before the
    // targets and ball, over the light inside the gate.
    const gateArt = this.table.gates ? artFor('gate', art) : null;
    const p0 = this.table.platform;
    this.gateSprites = gateArt && this.table.gates.map((gt) =>
      faceLeft(addSprite(scene, gateArt, gt.hinge, p0.y - p0.r + offsetY), gt.side > 0));
    // Drop targets drawn as sprites where the table has them: the Firmament's golden shields, facing
    // outward from the middle, or else a stone or wooden block turned to lie along its target.
    const shield = this.table.targets?.length ? artFor('shield', art) : null;
    const block = this.table.targets?.length && !shield ? artFor('target', art) : null;
    this.targetSprites = shield ? this.table.targets.map((t) =>
      faceLeft(addSprite(scene, shield, (t.ax + t.bx) / 2, (t.ay + t.by) / 2 + offsetY), t.ax > FIELD.left + (FIELD.right - FIELD.left) / 2))
      : block ? this.table.targets.map((t) =>
        addSprite(scene, block, (t.ax + t.bx) / 2, (t.ay + t.by) / 2 + offsetY).setRotation(Math.atan2(t.by - t.ay, t.bx - t.ax)))
      : null;
    this.gfx = scene.add.graphics({ y: offsetY });
    const bumper = artFor('bumper', art);
    const frames = bumper ? spec(bumper).frames ?? 1 : 1;
    this.bumperSprites = bumper && this.table.bumpers.map((b, i) => addSprite(scene, bumper, b.x, b.y + offsetY, { startFrame: (i * 2) % frames }));
    const flipper = artFor('flipper', art);
    this.flipperSprites = flipper && sim.flippers.map(() => addSprite(scene, flipper));
    const doorArt = this.table.door ? artFor('door', art) : null;
    this.doorSprite = doorArt ? addSprite(scene, doorArt) : null;
    const crystal = artFor('crystal', art);
    this.crystalSprite = crystal && sim.crystal ? addSprite(scene, crystal) : null;
  }

  /**
   * Stone walls: the wall sprite tiled along every solid wall, turned to its angle, with the
   * pattern running on unbroken through walls that join end to end (the curved corners), and a
   * capital wherever walls meet at an angle or stop.
   */
  layWalls(scene, key, jointKey, offsetY) {
    const { h, scale = ART_SCALE } = spec(key);
    const solid = this.table.walls.filter((s) => (!s.oneWay || s.solid) && !s.hidden);
    const ends = new Map(); // endpoint -> directions of the walls that meet there
    const at = (x, y) => `${Math.round(x)},${Math.round(y)}`;
    const meet = (x, y, angle) => {
      const k = at(x, y);
      if (!ends.has(k)) ends.set(k, { x, y, angles: [] });
      ends.get(k).angles.push(angle);
    };
    let last = null;
    let run = 0; // distance along a chain of walls, so the pattern doesn't restart at each joint
    for (const s of solid) {
      const len = Math.hypot(s.bx - s.ax, s.by - s.ay);
      const angle = Math.atan2(s.by - s.ay, s.bx - s.ax);
      if (!last || at(last.bx, last.by) !== at(s.ax, s.ay)) run = 0;
      scene.add.tileSprite((s.ax + s.bx) / 2, (s.ay + s.by) / 2 + offsetY, (len + 1) / scale, h, key)
        .setScale(scale).setRotation(angle).setTilePosition(run / scale, 0);
      run += len;
      last = s;
      meet(s.ax, s.ay, angle);
      meet(s.bx, s.by, angle + Math.PI);
    }
    if (!jointKey) return;
    for (const { x, y, angles } of ends.values()) {
      // A bend of a few degrees is part of a curve, not a corner.
      const straight = angles.length === 2 && Math.abs(Math.cos(angles[0] - angles[1]) + 1) < 0.06;
      if (!straight) addSprite(scene, jointKey, x, y + offsetY);
    }
  }

  /**
   * The exit in gold sprites: the platform plate tiled along its length, and the doorway in two
   * layers, the back behind the demon and the front jamb over it, so the demon walks through.
   */
  layExit(scene, plate, door, front, offsetY) {
    const p = this.table.platform;
    const [x0, x1] = p.dir ? [Math.min(p.openX, p.shaftX + p.dir * 18), Math.max(p.openX, p.shaftX + p.dir * 18)] : [p.ax, p.bx];
    if (plate) {
      const { h, origin, scale = ART_SCALE } = spec(plate);
      scene.add.tileSprite(x0, p.y + offsetY, (x1 - x0) / scale, h, plate).setOrigin(0, origin[1] / h).setScale(scale);
    }
    if (!door || !p.dir) return;
    const frame = p.dir > 0 ? 0 : 1;
    addSprite(scene, door, p.doorX, p.y - p.r + offsetY).setFrame(frame);
    // Above the demon (depth 0) and the table, below the effects and the HUD.
    if (front) addSprite(scene, front, p.doorX, p.y - p.r + offsetY).setFrame(frame).setDepth(1);
  }

  drawFixed(g, stone = false, exitArt = {}) {
    const { walls, platform: p, theme } = this.table;
    // Thick dim stroke with a thin bright core, unless the walls are stone sprites.
    for (const [w, c] of stone ? [] : [[9, theme.wallDim], [3, theme.wall]]) {
      g.lineStyle(w, c, 1);
      for (const s of walls) if ((!s.oneWay || s.solid) && !s.hidden) g.lineBetween(s.ax, s.ay, s.bx, s.by);
    }
    g.lineStyle(3, theme.wall, theme.oneWayAlpha ?? 0.4);
    for (const s of walls) if (s.oneWay && !s.solid) g.lineBetween(s.ax, s.ay, s.bx, s.by);

    if (!p.dir) {
      // A gate in the middle of the table: light pouring down onto a gold floor.
      const top = Math.min(...this.table.targets.map((t) => t.ay));
      for (let i = 0; i < 6; i++) g.fillStyle(GLOW, 0.05).fillRect(p.ax + i * 6, top, p.bx - p.ax - i * 12, p.y - top);
      if (!exitArt.plate) g.lineStyle(p.r * 2, COLORS.platform, 1).lineBetween(p.ax, p.y, p.bx, p.y);
      return;
    }
    // The exit: a gold platform and a doorway through to the shaft.
    if (!exitArt.door) {
      g.fillStyle(COLORS.bg, 1).fillRect(p.doorX - 6, p.y - 68, 12, 64);
      g.lineStyle(2, COLORS.platform, 0.8).strokeRect(p.doorX - 6, p.y - 68, 12, 64);
    }
    if (!exitArt.plate) g.lineStyle(p.r * 2, COLORS.platform, 1).lineBetween(p.openX, p.y, p.shaftX + p.dir * 18, p.y);
  }

  hit(type, i) {
    if (type in this.flash) this.flash[type][i] = 1;
  }

  render(dt, now, charge) {
    const g = this.gfx;
    const { bumpers, slings, theme } = this.table;
    for (const group of Object.values(this.flash)) {
      for (const i of Object.keys(group)) group[i] = Math.max(0, group[i] - dt * 5);
    }
    g.clear();

    bumpers.forEach((b, i) => {
      const f = this.flash.bumper[i] || 0;
      const sprite = this.bumperSprites?.[i];
      if (sprite) {
        // A hit swells the sprite and throws a flash of light behind it.
        sprite.setScale((spec(sprite.texture.key).scale ?? ART_SCALE) * (1 + 0.15 * f));
        if (f > 0) g.fillStyle(0xffd27a, 0.5 * f).fillCircle(b.x, b.y, b.r + 10 * f);
        return;
      }
      g.fillStyle(theme.bumper, 0.2 + 0.5 * f).fillCircle(b.x, b.y, b.r + 2 + 6 * f);
      g.lineStyle(4, f > 0.5 ? 0xffffff : theme.bumper, 1).strokeCircle(b.x, b.y, b.r - 2);
      g.fillStyle(theme.bumper, 1).fillCircle(b.x, b.y, b.r * 0.35);
    });
    slings.forEach((s, i) => {
      g.lineStyle(8, (this.flash.sling[i] || 0) > 0.4 ? COLORS.titlePurple : COLORS.sling, 1).lineBetween(s.ax, s.ay, s.bx, s.by);
    });

    if (this.table.lane) {
      const y = FIELD.laneStartY + PHYS.ballR + charge * PLUNGER_TRAVEL;
      if (this.lanePlunger) this.lanePlunger.set(y + this.offsetY);
      else {
        g.fillStyle(COLORS.platform, 1).fillRect(FIELD.laneX - 14, y, 28, 5);
        g.lineStyle(3, COLORS.platform, 0.6).lineBetween(FIELD.laneX, y, FIELD.laneX, 960);
      }
    }
    if (this.exitPlunger) {
      // At rest its head stands just proud of the floor; squeezed it sinks flush; fired it leaps.
      const p = this.table.platform;
      this.exitPlunger.set(p.y - p.r - EXIT_PAD + this.exitPress * EXIT_PAD + this.offsetY);
    }
    if (this.table.door) this.drawDoor(g, now);
    if (this.table.gates) this.drawGates(g);
    if (this.table.targets) this.drawTargets(g, now);
    const k = this.sim.crystal;
    const bob = k ? k.y + Math.sin(now * 2.5) * 2 : 0;
    if (this.crystalSprite) {
      this.crystalSprite.setVisible(!k.taken).setPosition(k.x, bob + this.offsetY);
      // The backlit glow, breathing behind the sprite as it does behind the code drawing.
      if (!k.taken) g.fillStyle(CRYSTAL, 0.25 * (0.85 + 0.15 * Math.sin(now * 5))).fillCircle(k.x, bob, k.r * 1.6);
    }
    else if (k && !k.taken) drawCrystal(g, k.x, bob, k.r, 0.85 + 0.15 * Math.sin(now * 5));
    this.sim.flippers.forEach((f, i) => {
      const sprite = this.flipperSprites?.[i];
      if (!sprite) return drawFlipper(g, f);
      // The art points right from its pivot; a flipper pointing left is the mirror image.
      const left = f.side < 0;
      const angle = Math.atan2(f.tip.y - f.pivot.y, f.tip.x - f.pivot.x);
      faceLeft(sprite, left).setPosition(f.pivot.x, f.pivot.y + this.offsetY).setRotation(left ? angle - Math.PI : angle);
    });
  }

  /** The gate leaves swing open toward you about their hinges, so they narrow as they open. */
  drawGates(g) {
    this.table.gates.forEach((gt, i) => {
      const { swing } = this.sim.gates[i];
      const sprite = this.gateSprites?.[i];
      if (sprite) return sprite.setScale(1 - 0.85 * swing, 1);
      if (swing < 1) g.lineStyle(gt.r * 2, COLORS.platform, 1 - swing).lineBetween(gt.x, gt.ay, gt.x, gt.by);
    });
  }

  /** Standing targets are solid; dropped ones are a faint outline that blinks before popping up. */
  drawTargets(g, now) {
    const { targets, theme } = this.table;
    this.sim.targets.forEach(({ up, timer }, i) => {
      const t = targets[i];
      const sprite = this.targetSprites?.[i];
      if (sprite) {
        // Down, a target is a faint ghost that blinks before it stands back up; hit, it flashes.
        const blink = !up && timer < DOOR_WARNING && Math.sin(now * 20) > 0;
        sprite.setAlpha(up ? 1 : blink ? 0.6 : 0.15);
        if (up && (this.flash.target[i] || 0) > 0.3) sprite.setTintFill(0xffffff); else sprite.clearTint();
        return;
      }
      // Pulled in a little at each end, so neighbouring targets read as separate pieces.
      const len = Math.hypot(t.bx - t.ax, t.by - t.ay);
      const [ux, uy] = [((t.bx - t.ax) / len) * 4, ((t.by - t.ay) / len) * 4];
      const ends = [t.ax + ux, t.ay + uy, t.bx - ux, t.by - uy];
      if (up) {
        const f = this.flash.target[i] || 0;
        g.lineStyle(10, f > 0.3 ? 0xffffff : theme.target, 1).lineBetween(...ends);
        return;
      }
      const blink = timer < DOOR_WARNING && Math.sin(now * 20) > 0;
      g.lineStyle(2, theme.target, blink ? 0.8 : 0.2).lineBetween(...ends);
    });
  }

  drawDoor(g, now) {
    const t = this.table.door;
    const tip = this.sim.doorTip;
    const { timer, isOpen } = this.sim.door;
    const blink = isOpen && timer < DOOR_WARNING && Math.sin(now * 20) > 0;
    if (this.doorSprite) {
      // The wooden door turns about its hinge; it glows gold while it blinks a warning before shutting.
      const angle = Math.atan2(tip.y - t.y, tip.x - t.x);
      this.doorSprite.setPosition(t.x, t.y + this.offsetY).setRotation(angle);
      if (blink) this.doorSprite.setTint(COLORS.platform); else this.doorSprite.clearTint();
      return;
    }
    const color = isOpen && !blink ? COLORS.platform : COLORS.door;
    g.lineStyle(t.r * 2, color, 1).lineBetween(t.x, t.y, tip.x, tip.y);
    g.fillStyle(color, 1).fillCircle(tip.x, tip.y, t.r).fillCircle(t.x, t.y, 7);
  }
}

function drawFlipper(g, { pivot: a, tip: b }) {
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
