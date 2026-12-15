// Placeholder demon, drawn in code. Real sprites replace this on day 4.
const EYE = 0xffc93c; // same gold as the horde

/** Curled into a ball. `spin` is the roll angle. */
export function drawCurled(g, x, y, r, color, spin) {
  const c = Math.cos(spin);
  const s = Math.sin(spin);
  const at = (px, py) => [x + (px * c - py * s) * r, y + (px * s + py * c) * r];
  g.fillStyle(color, 1);
  g.fillTriangle(...at(-0.75, -0.6), ...at(-0.25, -0.95), ...at(-0.75, -1.45));
  g.fillTriangle(...at(0.75, -0.6), ...at(0.25, -0.95), ...at(0.75, -1.45));
  g.fillCircle(x, y, r);
  g.fillStyle(EYE, 1);
  for (const ex of [-0.3, 0.3]) g.fillCircle(...at(ex, -0.15), r * 0.17);
}

const SCALE = 1.3; // uncurled size, to match the ball

/** Uncurled. (x, y) is the middle of the body, `dir` is the way it faces. */
export function drawUncurled(g, x, y, color, dir, pose, phase = 0) {
  const p = (px, py) => [x + px * dir * SCALE, y + py * SCALE];
  const limb = (...pts) => {
    for (let i = 0; i < pts.length - 1; i++) g.lineBetween(...p(...pts[i]), ...p(...pts[i + 1]));
  };
  g.lineStyle(4 * SCALE, color, 1);
  if (pose === 'leap') {
    limb([0, -2], [13, -9]);
    limb([0, -2], [9, 4]);
    limb([-3, 8], [-13, 11], [-17, 18]);
    limb([-2, 8], [3, 15], [-4, 20]);
  } else {
    const a = Math.sin(phase) * 7;
    limb([0, -2], [a, 6]);
    limb([0, -2], [-a, 6]);
    limb([0, 7], [a, 18]);
    limb([0, 7], [-a, 18]);
  }
  g.lineStyle(2 * SCALE, color, 1);
  limb([-3, 7], [-12, 5], [-16, -3]);
  g.fillStyle(color, 1);
  g.fillEllipse(...p(0, 1), 12 * SCALE, 18 * SCALE);
  g.fillCircle(...p(3, -12), 8 * SCALE);
  g.fillTriangle(...p(-4, -16), ...p(1, -19), ...p(-5, -26));
  g.fillTriangle(...p(5, -19), ...p(10, -16), ...p(12, -25));
  g.fillStyle(EYE, 1);
  g.fillCircle(...p(3, -13), 1.8 * SCALE);
  g.fillCircle(...p(8, -13), 1.8 * SCALE);
}

const ANGEL = 0x9fdcff; // light blue, once redeemed
const WING = 0xe8f6ff;
const HALO = 0xffd86b;

/** Standing with wings and a halo. `now` (seconds) flaps the wings. */
export function drawAngel(g, x, y, dir, now) {
  const flap = Math.sin(now * 9) * 6;
  const p = (px, py) => [x + px * SCALE, y + py * SCALE];
  g.fillStyle(WING, 0.9);
  for (const s of [-1, 1]) {
    g.fillTriangle(...p(s * 3, -6), ...p(s * 26, -20 - flap), ...p(s * 22, 0 - flap / 2));
    g.fillTriangle(...p(s * 3, -2), ...p(s * 22, 0 - flap / 2), ...p(s * 12, 8));
  }
  drawUncurled(g, x, y, ANGEL, dir, 'stand', 0);
  g.lineStyle(2.5, HALO, 1).strokeEllipse(...p(3 * dir, -31), 20 * SCALE, 6 * SCALE);
}
