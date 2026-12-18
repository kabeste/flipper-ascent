// The Firmament's bumper: a golden armillary sphere. A fixed outer meridian ring and a tilted
// horizon ring hold two crossed colure rings that turn about the polar axis, round a glowing
// pale core. Rings behind the core are darker and pass behind it; rings in front are bright.
//
//   node art/pixel/armillary.mjs   -> assets/sprites/bumper@firmament.png and art/pixel/armillary-preview.png
import { writePng, preview } from './png.mjs';

const S = 64, FRAMES = 4, C = S / 2 - 0.5;
const P = {
  out: '0b070d', gold0: '6e4a16', gold1: 'c99a3a', gold2: 'f2c14e', gold3: 'fff0b0',
  core0: '3a78a8', core1: '7fc8f0', core2: 'bfe8ff', core3: 'f4fcff',
};
const GOLD = ['gold0', 'gold1', 'gold2', 'gold3'];
const CORE = ['core0', 'core1', 'core2', 'core3'];
const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));

const PITCH = -0.38; // the viewer looks down on it a little, so the horizon ring is an ellipse
const view = ([x, y, z]) => {
  const c = Math.cos(PITCH), s = Math.sin(PITCH);
  return [x, y * c - z * s, y * s + z * c];
};
const spinY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];

function frame(f) {
  const spin = (f / FRAMES) * (Math.PI / 2); // two crossed colures repeat every quarter turn
  const color = Array.from({ length: S }, () => Array(S).fill(null));
  const depth = Array.from({ length: S }, () => Array(S).fill(-Infinity));
  const plot = (x, y, z, c) => {
    const px = Math.round(C + x), py = Math.round(C + y);
    if (px < 0 || py < 0 || px >= S || py >= S || z < depth[py][px]) return;
    depth[py][px] = z;
    color[py][px] = c;
  };
  // A ring of radius R in the plane spanned by u and v, `thick` px wide, already in view space
  // when `fixedInView`, else turned with the sphere and then viewed.
  const ring = (R, u, v, thick, { fixedInView = false, turn = 0 } = {}) => {
    const n = Math.ceil(R * 2 * Math.PI * 3);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      let p = [0, 1, 2].map((k) => R * (u[k] * Math.cos(t) + v[k] * Math.sin(t)));
      if (!fixedInView) p = view(spinY(p, turn));
      const [x, y, z] = p;
      // Lit from the top left and from the front: the near side of a ring is bright gold.
      const light = 0.42 + (z / R) * 0.55 + ((-x - y) / R) * 0.2;
      const c = GOLD[Math.max(0, Math.min(3, Math.round(light * 3.2)))];
      for (let dy = -thick; dy <= thick; dy += 0.5) for (let dx = -thick; dx <= thick; dx += 0.5) {
        if (dx * dx + dy * dy > thick * thick) continue;
        plot(x + dx, y + dy, z - Math.hypot(dx, dy), c);
      }
    }
  };
  // The fixed outer meridian, face on: the sphere's round silhouette, 50 px across.
  ring(24, [1, 0, 0], [0, 1, 0], 1.3, { fixedInView: true });
  // The horizon ring, level.
  ring(22.5, [1, 0, 0], [0, 0, 1], 0.8);
  // Two colure rings through the poles, at right angles, turning about the axis.
  ring(20.5, [1, 0, 0], [0, 1, 0], 0.6, { turn: spin });
  ring(20.5, [0, 0, 1], [0, 1, 0], 0.6, { turn: spin });
  // The ecliptic band, tilted, turning with them.
  const tilt = 0.41;
  ring(15, [1, 0, 0], [0, Math.sin(tilt), Math.cos(tilt)], 0.6, { turn: spin });
  // The polar axis, with a knob at each end.
  for (let k = -27; k <= 27; k += 0.5) {
    const [x, y, z] = view([0, k, 0]);
    plot(x, y, z, Math.abs(k) > 24.5 ? 'gold3' : 'gold1');
  }
  for (const k of [-27, 27]) {
    const [x, y] = view([0, k, 0]);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) plot(x + dx, y + dy, 40, dx || dy ? 'gold2' : 'gold3');
  }
  // The glowing core, a small pale orb, lit from the top left, shimmering slightly by frame.
  const R = 6.5;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d2 = x * x + y * y;
    if (d2 > R * R) continue;
    const z = Math.sqrt(R * R - d2);
    const lit = (z / R) * 0.6 + ((-x - y) / (R * 2)) * 0.6 + (f % 2) * 0.08;
    plot(x, y, z, CORE[Math.max(0, Math.min(3, Math.round(lit * 3.4)))]);
  }
  // Outline everything, so it reads on the marble.
  const out = color.map((r) => r.slice());
  color.forEach((row, y) => row.forEach((c, x) => {
    if (c) return;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => color[y + dy]?.[x + dx])) out[y][x] = 'out';
  }));
  return out;
}

const W = S * FRAMES;
const data = Buffer.alloc(W * S * 4);
for (let f = 0; f < FRAMES; f++) {
  frame(f).forEach((row, y) => row.forEach((c, x) => {
    if (!c) return;
    const i = (y * W + f * S + x) * 4;
    [data[i], data[i + 1], data[i + 2]] = rgb(P[c]);
    data[i + 3] = c === 'out' ? 210 : 255;
  }));
}
const img = { w: W, h: S, data };
writePng(new URL('../../assets/sprites/bumper@firmament.png', import.meta.url), img);
preview(img, 4, new URL('./armillary-preview.png', import.meta.url));
console.log('wrote assets/sprites/bumper@firmament.png and art/pixel/armillary-preview.png');
