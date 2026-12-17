// Tables made from a seed: the same seed always makes the same table, so seeds can be
// checked by tools/vet.js ahead of time and only the fair ones shipped.
import { FIELD as F, PHYS } from './constants.js';
import { arcSegments, closestPointOnSegment } from './physics.js';
import { CORNER, LIP, drainLedges, lowerHalf } from './tables.js';

const GAP = 4 * PHYS.ballR; // two ball widths between any two things on the playfield
const BUMPER_R = 25;
const TARGET_LEN = 40; // each of the 4 drop targets in a bank
const AREA = { top: 80, bottom: 680 }; // where obstacles may go

/** Small, fast, seedable random numbers (mulberry32). */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The layout of a generated table. Only the seed decides it: entry side, name and colours
 * are added on top by `generatedTable`, so a seed plays the same wherever it is used.
 */
export function generateLayout(seed) {
  const rng = makeRng(seed);
  const exit = rng() < 0.5 ? 'left' : 'right';
  const m = (x) => (exit === 'left' ? x : F.left + F.right - x); // layouts are drawn exiting left, then mirrored
  const { wall, walls, ...base } = lowerHalf({ left: F.left, right: F.right, outlanes: true });

  // Shell: the exit shaft on one side, a rounded corner on the other.
  const shaft = 65;
  const open = 148;
  wall(m(F.left), -20, m(F.left), 1000);
  wall(m(F.right), F.top + CORNER, m(F.right), 1000);
  const arc = arcSegments(F.right - CORNER, F.top + CORNER, CORNER, -Math.PI / 2, 0, 24);
  for (const [ax, ay, bx, by] of arc) wall(m(ax), ay, m(bx), by);
  // Part of the ceiling only blocks from below, so a demon falling from the table above drops through.
  const hatch = [190, 300];
  wall(m(shaft), F.top, m(hatch[0]), F.top);
  wall(m(hatch[0]), F.top, m(hatch[1]), F.top, { oneWay: true, nx: 0, ny: 1 });
  wall(m(hatch[1]), F.top, m(F.right - CORNER), F.top);
  wall(m(shaft), -20, m(shaft), 250);
  // The exit alcove, as in Mortal Realm: a ramp under the shaft, a sloped underside and roof, and a lip.
  wall(m(F.left), 345, m(shaft), 300);
  wall(m(shaft), 300, m(open), 258);
  wall(m(shaft), 104, m(open + 4), 154);
  wall(m(open), 250, m(open), 250 - LIP);
  drainLedges(wall);
  const platform = exit === 'left'
    ? { ax: shaft, bx: open, y: 250, r: 4, openX: open, dir: -1, doorX: shaft, shaftX: 42 }
    : { ax: m(open), bx: m(shaft), y: 250, r: 4, openX: m(open), dir: 1, doorX: m(shaft), shaftX: m(42) };

  // Everything an obstacle has to keep its distance from, as capsules.
  const solids = [...walls, ...base.slings.map((s) => ({ ...s, r: 4 })),
    { ax: platform.ax, ay: platform.y, bx: platform.bx, by: platform.y, r: platform.r }];
  const fits = (shape) => solids.every((s) => capsuleGap(shape, s) >= GAP);

  // About 1 table in 8 gets nothing at all: no bumpers (1 in 4) and no targets (1 in 2).
  const targets = [];
  if (rng() < 0.5) {
    for (let tries = 0; tries < 200; tries++) {
      const angle = [0, Math.PI / 2, Math.PI / 6, -Math.PI / 6][Math.floor(rng() * 4)];
      const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
      const half = (TARGET_LEN * 4) / 2;
      const cx = F.left + rng() * (F.right - F.left);
      const cy = AREA.top + rng() * (AREA.bottom - AREA.top);
      const bank = { ax: cx - ux * half, ay: cy - uy * half, bx: cx + ux * half, by: cy + uy * half, r: 3 };
      if (!fits(bank)) continue;
      for (let i = 0; i < 4; i++) {
        const [a, b] = [i * TARGET_LEN - half, (i + 1) * TARGET_LEN - half];
        targets.push({ ax: cx + ux * a, ay: cy + uy * a, bx: cx + ux * b, by: cy + uy * b, r: 3 });
      }
      solids.push(bank);
      break;
    }
  }
  const bumpers = [];
  const count = [0, 0, 1, 2, 2, 3, 3, 3][Math.floor(rng() * 8)];
  for (let tries = 0; bumpers.length < count && tries < 300; tries++) {
    const x = F.left + rng() * (F.right - F.left);
    const y = AREA.top + rng() * (AREA.bottom - AREA.top);
    const bumper = { ax: x, ay: y, bx: x, by: y, r: BUMPER_R };
    if (!fits(bumper)) continue;
    bumpers.push({ x: Math.round(x), y: Math.round(y), r: BUMPER_R });
    solids.push(bumper);
  }

  return { ...base, walls, seed, exit, bumpers, targets, targetReset: 30, platform, hatch: hatch.map(m).sort((a, b) => a - b), drainY: 975 };
}

const TIERS = [
  { names: ['Ashen Stair', 'Cinder Hollow', 'Sulphur Steps', 'Smoke Vault', 'Brimstone Rise', 'Ember Gallery'],
    theme: { wall: 0xd0748a, wallDim: 0x4a1a2a, bumper: 0xe0606f, title: '#e0403a', target: 0xffb0bc } },
  { names: ['Pale Terrace', 'Mist Cloister', 'Silver Stair', 'Dawn Hollow', 'Lantern Rise', 'Quiet Nave'],
    theme: { wall: 0xd8d4c0, wallDim: 0x3a3a34, bumper: 0xb8c8d8, title: '#bfe8ff', target: 0xf4f0e0 } },
];

/** A playable generated table: the seed's layout, entered from `entry`, dressed for its tier. */
export function generatedTable(seed, tier, entry) {
  const t = TIERS[tier];
  const layout = generateLayout(seed);
  // Above Mortal Realm the exit has Mortal Realm's swinging door: knock it open to get out.
  const door = tier ? exitDoor(layout.exit) : undefined;
  return { ...layout, name: t.names[seed % t.names.length], theme: t.theme, art: tier ? 'upper' : 'lower', entry, door };
}

/**
 * The door across the exit alcove, as in Mortal Realm: hinged at the tip of the alcove's roof,
 * hanging straight down when shut and swinging up under the roof when knocked open.
 */
export function exitDoor(exit) {
  const x = 148 + 4; // the roof's tip, just past the platform's open end
  const door = { x, y: 154, len: 70, r: 4, closed: Math.PI / 2, open: Math.PI + 0.4, speed: 9, openFor: 60 };
  return exit === 'left' ? door : { ...door, x: F.left + F.right - x, open: -0.4 };
}

/** Clear space between two capsules (circles are capsules with both ends together). */
export function capsuleGap(a, b) {
  return segmentDistance(a, b) - a.r - b.r;
}

function segmentDistance(a, b) {
  // Segments that don't cross are closest at one of the four endpoints.
  if (segmentsCross(a, b)) return 0;
  const d = (px, py, s) => {
    const c = closestPointOnSegment(px, py, s.ax, s.ay, s.bx, s.by);
    return Math.hypot(px - c.x, py - c.y);
  };
  return Math.min(d(a.ax, a.ay, b), d(a.bx, a.by, b), d(b.ax, b.ay, a), d(b.bx, b.by, a));
}

function segmentsCross(a, b) {
  const side = (px, py, s) => Math.sign((s.bx - s.ax) * (py - s.ay) - (s.by - s.ay) * (px - s.ax));
  return side(a.ax, a.ay, b) * side(a.bx, a.by, b) < 0 && side(b.ax, b.ay, a) * side(b.bx, b.by, a) < 0;
}
