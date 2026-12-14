// Table layouts. Each is plain data, so a new table is a new upper half on the shared lower half.
import { FIELD as F, FLIPPER, PHYS } from './constants.js';
import { arcSegments } from './physics.js';

const INLANE_ANGLE = (32 * Math.PI) / 180;
const mirror = (x) => F.left + F.laneWall - x;

/** Flipper guides, slingshots and launch lane: the same on every table. */
function lowerHalf() {
  const walls = [];
  const slings = [];
  const wall = (ax, ay, bx, by, extra = {}) => walls.push({ ax, ay, bx, by, r: 3, ...extra });

  // The guides end tangent to the flipper pivots so the ball rolls straight onto them.
  const P = FLIPPER.leftPivot;
  const lift = FLIPPER.r0 - 3;
  const endX = P.x + Math.sin(INLANE_ANGLE) * lift;
  const endY = P.y - Math.cos(INLANE_ANGLE) * lift;
  const guideY = (x) => endY - (endX - x) * Math.tan(INLANE_ANGLE);
  wall(F.left, guideY(F.left), endX, endY);
  wall(F.laneWall, guideY(F.left), mirror(endX), endY);

  // Chute under the flippers, so a ball knocked sideways down there can't leave the table.
  wall(P.x - 14, P.y, P.x - 14, 1000);
  wall(mirror(P.x - 14), P.y, mirror(P.x - 14), 1000);

  const clearance = (2 * PHYS.ballR + 16) / Math.cos(INLANE_ANGLE);
  const bot = [68, guideY(68) - clearance];
  const tip = [128, guideY(128) - clearance];
  const top = [68, bot[1] - 110];
  for (const m of [(x) => x, mirror]) {
    const [ax, bx, tx] = [m(top[0]), m(bot[0]), m(tip[0])];
    wall(ax, top[1], bx, bot[1]);
    wall(bx, bot[1], tx, tip[1]);
    const len = Math.hypot(tx - ax, tip[1] - top[1]);
    let nx = (tip[1] - top[1]) / len;
    let ny = -(tx - ax) / len;
    if ((F.centerX - ax) * nx < 0) { nx = -nx; ny = -ny; }
    slings.push({ ax, ay: top[1], bx: tx, by: tip[1], nx, ny });
  }

  // Launch lane. The angled cap throws the ball left into the playfield, and the one-way
  // gate stops it coming back.
  wall(F.right, 300, F.right, 960);
  wall(F.laneWall, 375, F.laneWall, 960);
  wall(F.laneWall, F.laneFloorY, F.right, F.laneFloorY);
  wall(F.right, 345, F.laneWall, 300);
  wall(F.laneWall, 300, F.laneWall, 375, { oneWay: true, gate: true, nx: -1, ny: 0 });
  return { walls, slings };
}

const LIP = 24; // raised edge that stops balls rolling straight onto the platform

function hell() {
  const { walls, slings } = lowerHalf();
  const wall = (ax, ay, bx, by) => walls.push({ ax, ay, bx, by, r: 3 });

  // Outer shell: left wall, rounded top-left corner, ceiling, and the shaft to the next table.
  const R = 200;
  wall(F.left, F.top + R, F.left, 763); // meets the flipper guide
  for (const s of arcSegments(F.left + R, F.top + R, R, Math.PI, Math.PI * 1.5, 24)) wall(...s);
  wall(F.left + R, F.top, F.laneWall, F.top);
  wall(F.laneWall, -20, F.laneWall, 250);
  wall(F.right, -20, F.right, 300);

  // The platform alcove: a sloped roof above and a sloped underside below, so the only way
  // in is sideways through the opening on its left.
  const platform = { ax: 392, ay: 250, bx: F.laneWall, by: 250, r: 4 };
  wall(F.laneWall, 104, 388, 154);
  wall(F.laneWall, 300, 392, 258);
  wall(392, 250, 392, 250 - LIP);

  const bumpers = [
    { x: 120, y: 300, r: 25 },
    { x: 235, y: 390, r: 25 },
    { x: 330, y: 290, r: 25 },
  ];
  return { name: 'Hell', walls, slings, bumpers, platform };
}

export const TABLES = [hell()];
