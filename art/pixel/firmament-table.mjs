// Builds the Firmament's floor (1x): white marble slabs with soft grey veins, and a little arched
// recess near each side wall holding a marble statue of the demon as an angel. The recess is a
// PixelLab image (art/pixel/firmament-table/recess.png); the other side is its mirror image.
// Like the other floors the art is quieted (contrast pulled toward the game's background colour),
// so the pale walls, gold bumpers and the ball stay brighter than it, then cut to the playfield:
// 500 x 940 from the walls' top left, with BOTH rounded top corners left clear. The Firmament has
// no side exit, so the game never mirrors it. Run: node art/pixel/firmament-table.mjs
import { readPng, writePng } from './png.mjs';

const W = 540, H = 960; // the whole table
const FIELD = { left: 20, right: 520, top: 20 };
const FW = 500, FH = 940;
const CORNER = 200; // src/tables.js
const BG = [10, 6, 18]; // COLORS.bg
const GAIN = 0.4; // how much of the art's contrast survives: the cream walls must stay brighter
const RECESS_Y = 494; // top of the recesses: below the right wall's ledge (y 380-480), above the drain ledges (y 588)
const RECESS_INSET = 4; // gap between a side wall and its recess

const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const sm = (t) => t * t * (3 - 2 * t);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * sm(xf) + (c - a) * sm(yf) + (a - b - c + d) * sm(xf) * sm(yf);
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2, y * 2, s + 1) * 0.3 + noise(x * 4, y * 4, s + 2) * 0.15;

/** Marble slabs: large staggered blocks, each with its own drift of veins, thin dark seams between. */
function marble() {
  const img = { w: W, h: H, data: Buffer.alloc(W * H * 4) };
  const SH = 96, SW = 128;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const row = Math.floor(y / SH), shift = (row % 2) * (SW / 2), col = Math.floor((x + shift) / SW);
    const sx = (x + shift) % SW, sy = y % SH, id = row * 37 + col;
    const i = (y * W + x) * 4;
    let v;
    if (sx === 0 || sy === 0) v = [150, 148, 150]; // the seam
    else {
      // Veins: thin lines where a warped stripe pattern crosses zero, each slab at its own angle.
      const ang = hash(id, 0, 3) * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang);
      const u = (x * ca + y * sa) / 70 + fbm(x / 55, y / 55, id) * 1.6;
      const vein = Math.abs(Math.sin(u * Math.PI));
      const fine = Math.abs(Math.sin((u * 2.7 + fbm(x / 18, y / 18, id + 5) * 2) * Math.PI));
      const cloud = (fbm(x / 30, y / 30, id + 9) - 0.5) * 0.12 + hash(id, 1, 3) * 0.05;
      let k = 0.92 + cloud;
      if (vein < 0.035) k -= 0.16; else if (vein < 0.09) k -= 0.06;
      if (fine < 0.02 && hash(id, 2, 3) < 0.5) k -= 0.05;
      if (sx === 1 || sy === 1) k += 0.05; // a lit edge along the top and left of each slab
      if (sx === SW - 1 || sy === SH - 1) k -= 0.08;
      k += (hash(x, y, 4) - 0.5) * 0.03;
      v = [236, 234, 230].map((c) => c * k);
    }
    for (let c = 0; c < 3; c++) img.data[i + c] = Math.max(0, Math.min(255, Math.round(v[c])));
    img.data[i + 3] = 255;
  }
  return img;
}

/** Lay `src` over `img` at (dx, dy), mirrored left to right if asked, blending by alpha. */
function lay(img, src, dx, dy, mirror) {
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const sx = mirror ? src.w - 1 - x : x, s = (y * src.w + sx) * 4, a = src.data[s + 3] / 255;
    const X = dx + x, Y = dy + y;
    if (!a || X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const d = (Y * W + X) * 4;
    for (let c = 0; c < 3; c++) img.data[d + c] = Math.round(img.data[d + c] * (1 - a) + src.data[s + c] * a);
  }
}

const img = marble();
const recess = readPng(new URL('firmament-table/recess.png', import.meta.url));
lay(img, recess, FIELD.left + RECESS_INSET, RECESS_Y, false);
lay(img, recess, FIELD.right - RECESS_INSET - recess.w, RECESS_Y, true); // the statue faces inward on both sides

const out = img.data;
for (let i = 0; i < out.length; i += 4) for (let c = 0; c < 3; c++) out[i + c] = Math.max(0, Math.min(255, Math.round(BG[c] + (out[i + c] - BG[c]) * GAIN)));
const cut = { w: FW, h: FH, data: Buffer.alloc(FW * FH * 4) };
for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
  const i = (y * FW + x) * 4;
  out.copy(cut.data, i, ((y + FIELD.top) * W + x + FIELD.left) * 4, ((y + FIELD.top) * W + x + FIELD.left + 1) * 4);
  const cornerL = x < CORNER && y < CORNER && Math.hypot(x + 0.5 - CORNER, y + 0.5 - CORNER) > CORNER;
  const cornerR = x >= FW - CORNER && y < CORNER && Math.hypot(x + 0.5 - (FW - CORNER), y + 0.5 - CORNER) > CORNER;
  if (cornerL || cornerR) cut.data[i + 3] = 0;
}
writePng(new URL('../../assets/sprites/table@firmament.png', import.meta.url), cut);
console.log(`wrote assets/sprites/table@firmament.png; recesses ${recess.w} x ${recess.h} at y ${RECESS_Y}`);
