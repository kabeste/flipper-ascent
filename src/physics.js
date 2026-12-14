// Minimal pinball physics: a ball against capsules (segments with radius) and circles.
// Run with many substeps per frame so fast balls never tunnel through flippers.

export function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const len2 = abx * abx + aby * aby || 1;
  let t = ((px - ax) * abx + (py - ay) * aby) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return { x: ax + abx * t, y: ay + aby * t, t };
}

/**
 * Collide a ball with a capsule. Radius may taper from r0 (at a) to r1 (at b).
 * surf(t) optionally returns the surface velocity at parameter t along the segment.
 * Returns the impact speed (>0) if the ball hit, otherwise 0.
 */
export function collideCapsule(ball, ax, ay, bx, by, r0, r1, restitution, surf) {
  const c = closestPointOnSegment(ball.x, ball.y, ax, ay, bx, by);
  const rad = r0 + (r1 - r0) * c.t;
  let dx = ball.x - c.x;
  let dy = ball.y - c.y;
  const minD = ball.r + rad;
  const d2 = dx * dx + dy * dy;
  if (d2 >= minD * minD) return 0;
  let d = Math.sqrt(d2);
  if (d < 1e-6) {
    // Dead center: push out along the segment normal.
    dx = -(by - ay);
    dy = bx - ax;
    d = Math.hypot(dx, dy) || 1;
  }
  const nx = dx / d;
  const ny = dy / d;
  ball.x = c.x + nx * minD;
  ball.y = c.y + ny * minD;

  let svx = 0;
  let svy = 0;
  if (surf) {
    const s = surf(c.t);
    svx = s.x;
    svy = s.y;
  }
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0.0001; // already separating; still counts as contact
  const jx = -(1 + restitution) * vn * nx;
  const jy = -(1 + restitution) * vn * ny;
  ball.vx += jx;
  ball.vy += jy;
  // A touch of tangential friction on real impacts only. Resting/rolling contacts touch
  // the surface every substep, so applying friction there would bleed off all speed.
  if (-vn > 120) {
    const tvx = rvx - vn * nx;
    const tvy = rvy - vn * ny;
    ball.vx -= tvx * 0.01;
    ball.vy -= tvy * 0.01;
  }
  return -vn;
}

/**
 * Collide with a circle. `kick` (px/s) is a minimum outgoing normal speed (pop bumpers).
 * vx/vy is the circle's own velocity (moving bosses). Returns impact speed or 0.
 */
export function collideCircle(ball, cx, cy, r, restitution, kick = 0, vx = 0, vy = 0) {
  let dx = ball.x - cx;
  let dy = ball.y - cy;
  const minD = ball.r + r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= minD * minD) return 0;
  const d = Math.sqrt(d2) || 1e-6;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = cx + nx * minD;
  ball.y = cy + ny * minD;
  const rvx = ball.vx - vx;
  const rvy = ball.vy - vy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0 && !kick) return 0.0001;
  const impact = Math.max(0, -vn);
  // Reflect normal component.
  let outN = impact * restitution;
  if (kick) outN = Math.max(outN + kick * 0.35, kick);
  const tvx = rvx - vn * nx;
  const tvy = rvy - vn * ny;
  ball.vx = vx + tvx + nx * outN;
  ball.vy = vy + tvy + ny * outN;
  return impact || 0.0001;
}

export function collideBalls(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minD = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= minD * minD || d2 === 0) return;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  const overlap = (minD - d) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn > 0) return;
  const j = -vn * 0.95;
  a.vx -= nx * j;
  a.vy -= ny * j;
  b.vx += nx * j;
  b.vy += ny * j;
}

/** Approximate an arc with segments. Angles in radians (screen space, y down). */
export function arcSegments(cx, cy, r, a0, a1, steps) {
  const segs = [];
  let px = cx + Math.cos(a0) * r;
  let py = cy + Math.sin(a0) * r;
  for (let i = 1; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    segs.push([px, py, x, y]);
    px = x;
    py = y;
  }
  return segs;
}
