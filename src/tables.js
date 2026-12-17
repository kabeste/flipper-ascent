// Table layouts. Each is plain data: walls, slingshots, bumpers, the exit and how you arrive.
import { FIELD as F, FLIPPER, PHYS } from './constants.js';
import { arcSegments } from './physics.js';

const INLANE_ANGLE = (32 * Math.PI) / 180;
const PIVOT_GAP = 175; // between the two flipper pivots
const OUTLANE = 42; // width of a side drain
export const LIP = 24; // raised edge that stops balls rolling straight onto a platform
export const CORNER = 200; // radius of the rounded top corners

/** Popping up out of the left or right side drain, on the side the last table's exit was. */
export function entryFrom(side) {
  return { x: side === 'left' ? F.left + OUTLANE / 2 : F.right - OUTLANE / 2, y: 930, vy: -1500, side };
}

/** Which side a table's exit is on, so the next table lets you in on the same side. */
export const exitSide = (table) => (table.platform.shaftX < table.centerX ? 'left' : 'right');

/** A ledge on the right wall that spoils the wall bank. When the demon arrives up the right
 * drain it only blocks from above, so it can pass up through it. */
function rightLedge(wall, entry) {
  if (entry.side === 'right') {
    const len = Math.hypot(65, 50);
    wall(F.right, 380, 455, 430, { oneWay: true, nx: -50 / len, ny: -65 / len, solid: true });
  } else {
    wall(F.right, 380, 455, 430);
    wall(455, 430, F.right, 480);
  }
}

/** Flippers, the guides above them and slingshots, between `left` and `right`. */
export function lowerHalf({ left, right, outlanes = false, chute = true }) {
  const walls = [];
  const slings = [];
  const wall = (ax, ay, bx, by, extra = {}) => walls.push({ ax, ay, bx, by, r: 3, ...extra });
  const mirror = (x) => left + right - x;
  const centerX = (left + right) / 2;
  const pivot = { x: centerX - PIVOT_GAP / 2, y: FLIPPER.pivotY };
  const inner = outlanes ? left + OUTLANE : left;

  // The guides end tangent to the flipper pivots so the ball rolls straight onto them.
  const lift = FLIPPER.r0 - 3;
  const endX = pivot.x + Math.sin(INLANE_ANGLE) * lift;
  const endY = pivot.y - Math.cos(INLANE_ANGLE) * lift;
  const guideY = (x) => endY - (endX - x) * Math.tan(INLANE_ANGLE);
  const clearance = (2 * PHYS.ballR + 16) / Math.cos(INLANE_ANGLE);
  const back = inner + (outlanes ? 2 * PHYS.ballR + 16 : 48);
  const tip = pivot.x - 32;

  for (const m of [(x) => x, mirror]) {
    wall(m(inner), guideY(inner), m(endX), endY);
    // Chute under the flippers, so a ball knocked sideways down there can't leave the table.
    if (chute) wall(m(pivot.x - 14), pivot.y, m(pivot.x - 14), 1000);

    const botY = guideY(back) - clearance;
    const tipY = guideY(tip) - clearance;
    const topY = botY - 110;
    if (outlanes) wall(m(inner), topY, m(inner), 1000); // side drain divider, as tall as the slingshot
    wall(m(back), topY, m(back), botY);
    wall(m(back), botY, m(tip), tipY);
    const dx = m(tip) - m(back);
    const len = Math.hypot(dx, tipY - topY);
    let nx = (tipY - topY) / len;
    let ny = -dx / len;
    if ((centerX - m(back)) * nx < 0) { nx = -nx; ny = -ny; }
    slings.push({ ax: m(back), ay: topY, bx: m(tip), by: tipY, nx, ny });
  }
  // The mouths of the side drains, for Easy mode to cover (closeSideDrains).
  const drains = outlanes ? [{ x0: left, x1: inner, y: guideY(back) - clearance - 110 }, { x0: mirror(inner), x1: right, y: guideY(back) - clearance - 110 }] : [];
  return { walls, slings, wall, centerX, drains, pivots: [pivot, { x: mirror(pivot.x), y: pivot.y }] };
}

const LID_SLOPE = 0.5; // how steeply Easy mode's drain lids fall toward the field (drop per px across)

/**
 * Easy mode: a stone lid over each side drain. It only blocks from above, so a demon arriving
 * still pops up through it, but nothing drains down it. It slopes down from the table's side wall
 * to the top of the drain's divider, so a ball landing on it rolls off into the inlane instead of
 * resting there.
 */
export function closeSideDrains(table) {
  const mid = (F.left + F.right) / 2;
  const lids = table.drains.map(({ x0, x1, y }) => {
    // The end at the table's side is raised; the end on the divider, nearer the middle, stays put.
    const outerLeft = Math.abs(x0 - mid) > Math.abs(x1 - mid);
    const drop = (x1 - x0) * LID_SLOPE;
    const [ay, by] = outerLeft ? [y - drop, y] : [y, y - drop];
    const len = Math.hypot(x1 - x0, by - ay);
    let [nx, ny] = [(by - ay) / len, -(x1 - x0) / len];
    if (ny > 0) [nx, ny] = [-nx, -ny]; // blocks from above
    return { ax: x0, ay, bx: x1, by, r: 3, oneWay: true, nx, ny, solid: true };
  });
  return { ...table, walls: [...table.walls, ...lids] };
}

/** Launch from the lane on the right, bank around, and leave through the platform on the right. */
function hell() {
  const { wall, ...base } = lowerHalf({ left: F.left, right: F.laneWall, chute: false });

  // Launch lane. The angled cap throws the ball left into the playfield, and the one-way
  // gate stops it coming back.
  wall(F.right, 300, F.right, 960);
  wall(F.laneWall, 375, F.laneWall, F.laneFloorY);
  wall(F.laneWall, F.laneFloorY, F.right, F.laneFloorY);
  wall(F.laneWall, F.laneFloorY, F.laneWall, 1000, { hidden: true }); // only the crawling demon gets through
  wall(F.right, 345, F.laneWall, 300);
  wall(F.laneWall, 300, F.laneWall, 375, { oneWay: true, nx: -1, ny: 0 });

  // Outer shell. Part of the ceiling only blocks from below, so a demon falling out of
  // Mortal Realm drops through it.
  const hatch = [225, 365];
  wall(F.left, F.top + CORNER, F.left, 1000);
  for (const s of arcSegments(F.left + CORNER, F.top + CORNER, CORNER, Math.PI, Math.PI * 1.5, 24)) wall(...s);
  wall(F.left + CORNER, F.top, hatch[0], F.top);
  wall(hatch[0], F.top, hatch[1], F.top, { oneWay: true, nx: 0, ny: 1 });
  wall(hatch[1], F.top, F.laneWall, F.top);
  wall(F.laneWall, -20, F.laneWall, 250);
  wall(F.right, -20, F.right, 300);

  // The exit alcove: a sloped roof above and a sloped underside below, so the only way in is
  // sideways through the opening.
  const open = 392;
  wall(F.laneWall, 104, open - 4, 154);
  wall(F.laneWall, 300, open, 258);
  wall(open, 250, open, 250 - LIP);

  return {
    ...base,
    name: 'The Inferno',
    art: 'inferno', // which table's sprites to use (src/art.js)
    theme: { wall: 0x3a1a5c, wallDim: 0x3a1a5c, oneWayAlpha: 1, bumper: 0x8a4dff, title: '#ff6a1f' }, // one purple, as the HUD border
    bumpers: [
      { x: 120, y: 300, r: 25 },
      { x: 235, y: 390, r: 25 },
      { x: 330, y: 290, r: 25 },
    ],
    platform: { ax: open, bx: F.laneWall, y: 250, r: 4, openX: open, dir: 1, doorX: F.laneWall, shaftX: F.laneX },
    lane: true,
    hatch,
    drainY: F.hordeY + 25,
  };
}

/** Pop up out of the left drain, and leave through a door on the left that you have to knock open. */
function purgatory(entry) {
  const { wall, ...base } = lowerHalf({ left: F.left, right: F.right, outlanes: true });
  const shaft = 65; // right edge of the exit shaft on the left

  wall(F.left, -20, F.left, 1000);
  wall(F.right, F.top + CORNER, F.right, 1000);
  for (const s of arcSegments(F.right - CORNER, F.top + CORNER, CORNER, -Math.PI / 2, 0, 24)) wall(...s);
  // Part of the ceiling only blocks from below, so a demon falling out of the Firmament drops through.
  const hatch = [190, 300];
  wall(shaft, F.top, hatch[0], F.top);
  wall(hatch[0], F.top, hatch[1], F.top, { oneWay: true, nx: 0, ny: 1 });
  wall(hatch[1], F.top, F.right - CORNER, F.top);
  wall(shaft, -20, shaft, 250);

  // Underside of the exit. It also throws the arriving demon right, into the playfield.
  const open = 148;
  wall(F.left, 345, shaft, 300);
  wall(shaft, 300, open, 258);
  wall(shaft, 104, open + 4, 154);
  wall(open, 250, open, 250 - LIP);

  rightLedge(wall, entry); // spoils the wall bank that works in Hell

  drainLedges(wall);

  return {
    ...base,
    name: 'Mortal Realm',
    art: 'mortal-realm', // which table's sprites to use (src/art.js)
    theme: { wall: 0x9fb8d0, wallDim: 0x2a3a50, bumper: 0x5f9fc8, title: '#8f72e6' },
    bumpers: [
      { x: 270, y: 440, r: 25 },
      { x: 385, y: 200, r: 25 },
    ],
    platform: { ax: shaft, bx: open, y: 250, r: 4, openX: open, dir: -1, doorX: shaft, shaftX: 42 },
    // Hinged at the edge of the roof. Angles are in radians: straight down is closed, and
    // open tucks it up inside, against the underside of the roof.
    door: { x: open + 4, y: 154, len: 70, r: 4, closed: Math.PI / 2, open: Math.PI + 0.4, speed: 9, openFor: 60 },
    entry,
    hatch,
    drainY: 975,
  };
}

/** Pop up out of the left drain. The gate is in the middle, walled in by drop targets. */
function heavensGate(entry) {
  const { wall, ...base } = lowerHalf({ left: F.left, right: F.right, outlanes: true });
  wall(F.left, F.top + CORNER, F.left, 1000);
  wall(F.right, F.top + CORNER, F.right, 1000);
  for (const s of arcSegments(F.left + CORNER, F.top + CORNER, CORNER, Math.PI, Math.PI * 1.5, 24)) wall(...s);
  for (const s of arcSegments(F.right - CORNER, F.top + CORNER, CORNER, -Math.PI / 2, 0, 24)) wall(...s);
  wall(F.left + CORNER, F.top, F.right - CORNER, F.top);
  drainLedges(wall);
  rightLedge(wall, entry); // so a ball coming round the top doesn't run straight down the right wall

  // The gate: a peaked roof, a floor with a pointed underside, and a column of two drop
  // targets on each side. Behind each column hangs a golden gate leaf: once both targets on
  // its side are down, a hit swings it open, so it takes three hits to get in from one side.
  const [l, r, cx] = [215, 325, 270];
  const [top, floor] = [138, 250];
  const mid = (top + floor) / 2;
  // The roof: where there's art, the stone arch round the gate draws it instead (src/tableView.js).
  wall(l, top, cx, 108, { roof: true });
  wall(cx, 108, r, top, { roof: true });
  wall(l, floor, cx, 290);
  wall(cx, 290, r, floor);
  // The targets are golden shields standing just outside the stone arch round the gate, and the
  // shut gate leaves stop the ball at the arch's outer face. Ledges top and bottom close the gap
  // between, so the ball can only reach a leaf through its side's shields.
  const ARCH = 17; // the arch's thickness outside the gate (art/pixel/firmament.mjs)
  const [sl, sr] = [l - ARCH - 13, r + ARCH + 13]; // the shield columns
  const [fl, fr] = [l - ARCH + 2, r + ARCH - 2]; // where the shut leaves stop the ball
  wall(sl, top, l, top, { roof: true });
  wall(r, top, sr, top, { roof: true });
  wall(sl, floor, l, floor);
  wall(r, floor, sr, floor);
  const column = (x) => [{ ax: x, ay: top, bx: x, by: mid, r: 4 }, { ax: x, ay: mid, bx: x, by: floor, r: 4 }];

  return {
    ...base,
    name: 'The Firmament',
    art: 'firmament', // which table's sprites to use (src/art.js)
    theme: { wall: 0xf3e2b0, wallDim: 0x4a3c20, bumper: 0xf2c96e, title: '#f2c14e', target: 0x6cc8ff },
    bumpers: [
      { x: 95, y: 330, r: 25 },
      { x: 445, y: 330, r: 25 },
      { x: 270, y: 470, r: 25 },
    ],
    targets: [...column(sl), ...column(sr)],
    // The gate leaves, just inside each column: hinged at the side, meeting in the middle.
    gates: [
      { x: fl, ay: top, by: floor, r: 3, targets: [0, 1], side: -1, hinge: l },
      { x: fr, ay: top, by: floor, r: 3, targets: [2, 3], side: 1, hinge: r },
    ],
    targetReset: 30, // seconds before a dropped target pops back up
    jumpReach: 30, // how much further up and down the uncurled demon reaches than the ball
    platform: { ax: l, bx: r, y: floor, r: 4, openX: cx, dir: 0, shaftX: cx },
    entry,
    drainY: 975,
  };
}

/** Small ledges above the side drains turn away balls hugging the walls. They only block
 * from above, so a demon arriving up the left drain passes through. */
export function drainLedges(wall) {
  const [dx, dy, y] = [14, 17, 588];
  const len = Math.hypot(dx, dy);
  wall(F.left, y, F.left + dx, y + dy, { oneWay: true, nx: dy / len, ny: -dx / len });
  wall(F.right, y, F.right - dx, y + dy, { oneWay: true, nx: -dy / len, ny: -dx / len });
}

export { hell, purgatory, heavensGate };
