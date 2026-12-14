// Draws one table: the fixed parts once, and the moving parts every frame.
import { COLORS, FIELD, FLIPPER, PHYS } from './constants.js';

export const PLUNGER_TRAVEL = 45;
const DOOR_WARNING = 5; // seconds of blinking before the door shuts

export class TableView {
  constructor(scene, sim, offsetY) {
    this.sim = sim;
    this.table = sim.table;
    this.offsetY = offsetY; // where this table sits in the stack
    this.flash = { bumper: {}, sling: {} };
    this.drawFixed(scene.add.graphics({ y: offsetY }));
    this.gfx = scene.add.graphics({ y: offsetY });
  }

  drawFixed(g) {
    const { walls, platform: p, theme } = this.table;
    // Thick dim stroke with a thin bright core.
    for (const [w, c] of [[9, theme.wallDim], [3, theme.wall]]) {
      g.lineStyle(w, c, 1);
      for (const s of walls) if (!s.oneWay && !s.hidden) g.lineBetween(s.ax, s.ay, s.bx, s.by);
    }
    g.lineStyle(3, theme.wall, 0.4);
    for (const s of walls) if (s.oneWay) g.lineBetween(s.ax, s.ay, s.bx, s.by);

    // The exit: a gold platform and a doorway through to the shaft.
    g.fillStyle(COLORS.bg, 1).fillRect(p.doorX - 6, p.y - 68, 12, 64);
    g.lineStyle(2, COLORS.platform, 0.8).strokeRect(p.doorX - 6, p.y - 68, 12, 64);
    g.lineStyle(p.r * 2, COLORS.platform, 1).lineBetween(p.openX, p.y, p.shaftX + p.dir * 18, p.y);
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
      g.fillStyle(theme.bumper, 0.2 + 0.5 * f).fillCircle(b.x, b.y, b.r + 2 + 6 * f);
      g.lineStyle(4, f > 0.5 ? 0xffffff : theme.bumper, 1).strokeCircle(b.x, b.y, b.r - 2);
      g.fillStyle(theme.bumper, 1).fillCircle(b.x, b.y, b.r * 0.35);
    });
    slings.forEach((s, i) => {
      g.lineStyle(8, (this.flash.sling[i] || 0) > 0.4 ? 0xffffff : COLORS.sling, 1).lineBetween(s.ax, s.ay, s.bx, s.by);
    });

    if (this.table.lane) {
      const y = FIELD.laneStartY + PHYS.ballR + charge * PLUNGER_TRAVEL;
      g.fillStyle(COLORS.platform, 1).fillRect(FIELD.laneX - 14, y, 28, 5);
      g.lineStyle(3, COLORS.platform, 0.6).lineBetween(FIELD.laneX, y, FIELD.laneX, 960);
    }
    if (this.table.door) this.drawDoor(g, now);
    for (const f of this.sim.flippers) drawFlipper(g, f);
  }

  drawDoor(g, now) {
    const t = this.table.door;
    const tip = this.sim.doorTip;
    const { timer, isOpen } = this.sim.door;
    const blink = isOpen && timer < DOOR_WARNING && Math.sin(now * 20) > 0;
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
