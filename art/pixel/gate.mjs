// The Firmament's golden gate: one leaf of a pair that meets in the middle under the arch, after a
// wrought gate with sunlight pouring through its scrollwork. Gold curls on a see-through ground, so
// the light inside the gate shows between them. Drawn with its hinge on the left; the game mirrors
// it for the right-hand leaf.
//
//   node art/pixel/gate.mjs   -> assets/sprites/gate.png and art/pixel/gate-preview.png
import { writePng, preview } from './png.mjs';

const W = 54, H = 132; // hinge at x 0, meeting stile at the right; the floor at the bottom

const P = {
  out: '0b070d', gold0: '6e4a16', gold1: 'c99a3a', gold2: 'f2c14e', gold3: 'fff0b0',
};
const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));

const g = Array.from({ length: H }, () => Array(W).fill(null));
const put = (x, y, c) => {
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && x < W && y >= 0 && y < H && inside(x, y)) g[y][x] = c;
};

// The leaf's top: a quarter arch, low at the hinge and high where the two leaves meet.
const topAt = (x) => 32 - 28 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - x / (W - 1), 2)));
function inside(x, y) { return y >= topAt(x) - 0.5 && y < H; }

// ---- The frame: hinge stile, meeting stile, bottom rail and the arched top rail.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!inside(x, y)) continue;
  const t = topAt(x);
  if (x <= 2) g[y][x] = x === 0 ? 'gold3' : x === 1 ? 'gold2' : 'gold1'; // hinge stile, lit edge outward
  else if (x >= W - 3) g[y][x] = x === W - 1 ? 'gold0' : x === W - 2 ? 'gold1' : 'gold2'; // meeting stile
  else if (y >= H - 4) g[y][x] = y === H - 4 ? 'gold3' : y === H - 1 ? 'gold0' : 'gold1'; // bottom rail
  else if (y < t + 3) g[y][x] = y < t + 1 ? 'gold3' : y < t + 2 ? 'gold2' : 'gold1'; // arched top rail
}
// A middle rail tying the scrollwork together, as wrought gates have.
const RAIL = 78;
for (let x = 3; x < W - 3; x++) { g[RAIL][x] = 'gold2'; g[RAIL + 1][x] = 'gold1'; }
// Hinge knuckles on the stile.
for (const y of [14, 64, 112]) for (let k = 0; k < 6; k++) { put(0, y + k, k < 2 ? 'gold3' : 'gold2'); put(1, y + k, 'gold2'); put(2, y + k, 'gold1'); }
// The latch plate on the meeting stile, where the two leaves' handles meet.
for (let y = 84; y < 98; y++) for (let x = W - 7; x < W - 3; x++) g[y][x] = y === 84 || x === W - 7 ? 'gold3' : y === 97 ? 'gold0' : 'gold2';
for (let y = 88; y < 94; y++) g[y][W - 5] = 'gold0';

// ---- The scrollwork: spiral curls, lit on their upper-left side.
function curl(cx, cy, R, turns, start, dir) {
  const steps = 260;
  let last = null;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = start + dir * t * turns * Math.PI * 2;
    const r = R * (1 - t * 0.85);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    const key = `${Math.round(x)},${Math.round(y)}`;
    if (key === last) continue;
    last = key;
    // Light from the top left: the part of the curl facing up-left catches it.
    const lit = -Math.cos(a) * 0.7 - Math.sin(a) * 0.7;
    put(x, y, lit > 0.45 ? 'gold3' : lit > -0.2 ? 'gold2' : 'gold1');
  }
  // The scroll's end: a little knob at its heart.
  put(cx + Math.cos(start + dir * turns * Math.PI * 2) * R * 0.15, cy + Math.sin(start + dir * turns * Math.PI * 2) * R * 0.15, 'gold3');
}
// A stem: a gentle S between two points, for the curls to grow from.
function stem(x0, y0, x1, y1, bend) {
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t + Math.sin(t * Math.PI * 2) * bend;
    const y = y0 + (y1 - y0) * t;
    put(x, y, (x1 - x0) * bend > 0 === t < 0.5 ? 'gold2' : 'gold1');
  }
}

// Two vertical stems run up each panel, and curls branch off them, alternating sides.
stem(16, H - 5, 16, RAIL + 2, 3);
stem(37, H - 5, 37, RAIL + 2, -3);
stem(16, RAIL - 1, 18, topAt(18) + 3, -3);
stem(37, RAIL - 1, 35, topAt(35) + 3, 3);
const curls = [
  // lower panel
  [9, 120, 6, 1.2, 0, 1], [26, 116, 6.5, 1.2, Math.PI, -1], [45, 120, 6, 1.2, Math.PI, -1],
  [10, 102, 6, 1.2, -Math.PI / 2, 1], [26, 98, 6, 1.2, Math.PI / 2, 1], [44, 102, 6, 1.2, -Math.PI / 2, -1],
  [26, 84, 5, 1.1, 0, -1],
  // upper panel
  [9, 68, 6, 1.2, 0, 1], [26, 64, 6.5, 1.25, Math.PI, -1], [45, 68, 6, 1.2, Math.PI, -1],
  [10, 50, 6, 1.2, -Math.PI / 2, 1], [27, 46, 6, 1.2, Math.PI / 2, 1], [44, 48, 6, 1.2, -Math.PI / 2, -1],
  [13, 35, 5, 1.1, Math.PI, -1], [28, 30, 5, 1.1, 0, 1], [44, 26, 5, 1.1, Math.PI, -1],
];
for (const c of curls) curl(...c);

// ---- A dark outline round all the gold, so it reads against the bright light behind.
const outline = g.map((row) => row.slice());
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (g[y][x]) continue;
  if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== 'out')) outline[y][x] = 'out';
}

const data = Buffer.alloc(W * H * 4);
outline.forEach((row, y) => row.forEach((c, x) => {
  if (!c) return;
  const i = (y * W + x) * 4;
  [data[i], data[i + 1], data[i + 2]] = rgb(P[c]);
  data[i + 3] = c === 'out' ? 200 : 255;
}));
const img = { w: W, h: H, data };
writePng(new URL('../../assets/sprites/gate.png', import.meta.url), img);

// Preview: the pair, enlarged, over the gate's light.
const Z = 4, PW = W * 2 + 2;
const pair = { w: PW, h: H, data: Buffer.alloc(PW * H * 4) };
for (let y = 0; y < H; y++) for (let x = 0; x < PW; x++) {
  const i = (y * PW + x) * 4;
  const glow = 0.55 + 0.35 * Math.exp(-(((x - PW / 2) / 30) ** 2 + ((y - 40) / 50) ** 2));
  [pair.data[i], pair.data[i + 1], pair.data[i + 2], pair.data[i + 3]] = [Math.round(255 * glow), Math.round(241 * glow), Math.round(196 * glow), 255];
  const sx = x < W ? x : x >= W + 2 ? PW - 1 - x : -1;
  if (sx < 0) continue;
  const s = (y * W + sx) * 4;
  const a = data[s + 3] / 255;
  for (let c = 0; c < 3; c++) pair.data[i + c] = Math.round(pair.data[i + c] * (1 - a) + data[s + c] * a);
}
preview(pair, Z, new URL('./gate-preview.png', import.meta.url));
console.log('wrote assets/sprites/gate.png and art/pixel/gate-preview.png');
