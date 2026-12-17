// The Firmament's drop targets as golden shields seen side on, standing guard just outside the
// stone arch: the convex face bulges outward with a boss at its heart, the flat back carries a
// grip. Drawn facing left (the left-hand column); the game mirrors it for the right.
//
//   node art/pixel/shield.mjs   -> assets/sprites/shield@firmament.png and art/pixel/shield-preview.png
import { writePng, preview } from './png.mjs';

const W = 14, H = 56;
const P = { out: '0b070d', gold0: '6e4a16', gold1: 'c99a3a', gold2: 'f2c14e', gold3: 'fff0b0' };
const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));

const BACK = 10; // the flat back, on the inner side
const g = Array.from({ length: H }, () => Array(W).fill(null));
for (let y = 1; y < H - 1; y++) {
  const t = (y - 1) / (H - 3); // 0 at the top, 1 at the point
  // A heater shield: broad and round at the top, tapering to a point at the bottom.
  const bulge = t < 0.35 ? Math.sqrt(t / 0.35) : Math.cos(((t - 0.35) / 0.65) * Math.PI / 2);
  const boss = Math.max(0, 1 - Math.abs(t - 0.4) / 0.09) * 2.5; // the round boss at its heart
  const front = Math.round(BACK - 1 - bulge * 5 - boss);
  if (front >= BACK) continue;
  for (let x = front; x <= BACK; x++) {
    const u = x - front; // 0 on the face
    g[y][x] = x === BACK ? 'gold0' : u === 0 ? (t < 0.5 ? 'gold3' : 'gold2') : u === 1 ? 'gold2' : 'gold1';
  }
}
// A rim line down the face, standing proud of it, and a glint on the boss.
for (let y = 6; y < H - 8; y += 1) {
  const row = g[y];
  const front = row.findIndex(Boolean);
  if (front >= 0 && row[front + 2] === 'gold1') row[front + 2] = 'gold0';
}
const bossY = Math.round(1 + 0.4 * (H - 3));
const bossX = g[bossY].findIndex(Boolean);
g[bossY][bossX + 1] = 'gold3';
g[bossY - 1][bossX + 1] = 'gold3';
// The grip on the back.
for (let y = bossY - 5; y <= bossY + 5; y++) g[y][BACK + 2] = y === bossY - 5 || y === bossY + 5 ? 'gold1' : 'gold0';
g[bossY - 5][BACK + 1] = 'gold1';
g[bossY + 5][BACK + 1] = 'gold1';

const out = g.map((r) => r.slice());
g.forEach((row, y) => row.forEach((c, x) => {
  if (c) return;
  if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx])) out[y][x] = 'out';
}));
const data = Buffer.alloc(W * H * 4);
out.forEach((row, y) => row.forEach((c, x) => {
  if (!c) return;
  const i = (y * W + x) * 4;
  [data[i], data[i + 1], data[i + 2]] = rgb(P[c]);
  data[i + 3] = 255;
}));
const img = { w: W, h: H, data };
writePng(new URL('../../assets/sprites/shield@firmament.png', import.meta.url), img);
preview(img, 6, new URL('./shield-preview.png', import.meta.url));
console.log('wrote assets/sprites/shield@firmament.png and art/pixel/shield-preview.png');
