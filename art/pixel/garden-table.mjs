// Builds the floors of Mortal Realm and the tables above it (1x): an old garden path of worn
// cobblestones, set in staggered rows with moss growing in the joints.
// - table@mortal-realm.png: cobbles all the way up. Mortal Realm and the first table above it use it.
// - table@upper-top.png, the table just under the Firmament: the same cobbles, with the fountain
//   niche from art/pixel/garden-table/niche.png laid over the top, if that file is there.
// Like the lower floors, the art is quieted (contrast pulled toward the game's background colour)
// and cut to the playfield, 500 x 940 from the walls' top left, with the rounded top-left corner
// left clear. Run: node art/pixel/garden-table.mjs
import { existsSync } from 'node:fs';
import { readPng, writePng } from './png.mjs';

const W = 540, H = 960; // the whole table
const FIELD = { left: 20, top: 20 };
const FW = 500, FH = 940;
const CORNER = 200;
const BG = [10, 6, 18]; // COLORS.bg
const GAIN = 0.42; // how much of the art's contrast survives: dark, so the ball and walls read

const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
// Smooth noise, for worn edges and the stone's mottling.
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const sm = (t) => t * t * (3 - 2 * t);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * sm(xf) + (c - a) * sm(yf) + (a - b - c + d) * sm(xf) * sm(yf);
}

// Stone colours, after the photo: grey, buff, warm brown and a bluish grey.
const STONES = [[150, 146, 136], [168, 156, 132], [150, 132, 112], [132, 138, 140], [158, 150, 140]];
const MOSS = [[58, 72, 30], [84, 100, 40], [112, 126, 52]];
const DIRT = [40, 38, 30];

function cobbles() {
  const img = { w: W, h: H, data: Buffer.alloc(W * H * 4) };
  const set = (x, y, [r, g, b]) => { const i = (y * W + x) * 4; img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255; };
  // The joints first: dark earth with moss.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const m = noise(x / 3, y / 3, 1) + hash(x, y, 2) * 0.5;
    set(x, y, m > 1.05 ? MOSS[2] : m > 0.8 ? MOSS[1] : m > 0.55 ? MOSS[0] : DIRT);
  }
  // Rows of stones, each row its own height, the stones staggered.
  let row = 0;
  for (let y0 = -6; y0 < H; row++) {
    const rh = 24 + Math.floor(hash(row, 0, 3) * 7);
    let x0 = -Math.floor(hash(row, 1, 3) * 30);
    for (let k = 0; x0 < W; k++) {
      const sw = 26 + Math.floor(hash(row, k, 4) * 20);
      const id = row * 100 + k, dy = Math.floor(hash(id, 9, 4) * 3), dh = Math.floor(hash(id, 10, 4) * 3);
      stone(set, x0 + 1, y0 + 1 + dy, sw - 3, rh - 3 - dy - dh, id);
      x0 += sw;
    }
    y0 += rh;
  }
  return img;
}

/** One worn cobble: a rounded block with ragged edges, lit from the top left, mottled. */
function stone(set, x0, y0, w, h, id) {
  const base = STONES[Math.floor(hash(id, 0, 5) * STONES.length)].map((c) => c * (0.85 + hash(id, 1, 5) * 0.25));
  const r = 4 + hash(id, 2, 5) * 4;
  for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    // Distance inside the rounded rectangle; ragged with noise so the edges look chipped.
    const cx = Math.max(x0 + r, Math.min(x0 + w - 1 - r, x)), cy = Math.max(y0 + r, Math.min(y0 + h - 1 - r, y));
    const inside = r - Math.hypot(x - cx, y - cy) + (noise(x / 3, y / 3, id) - 0.5) * 3.4;
    if (inside < 0) continue;
    // Bevel: lit along the top and left, shadowed along the bottom and right.
    const top = y - y0, left = x - x0, bottom = y0 + h - 1 - y, right = x0 + w - 1 - x;
    let k = 1;
    if (inside < 1.2) k = 0.55; // the worn edge falling into the joint
    else if (top < 3 || left < 2) k = 1.22;
    else if (bottom < 3 || right < 2) k = 0.72;
    k *= 0.88 + noise(x / 4, y / 4, id + 7) * 0.24 + (hash(x, y, id) - 0.5) * 0.08;
    // A spot of lichen now and then.
    if (noise(x / 3, y / 3, id + 13) > 0.93) { set(x, y, MOSS[1]); continue; }
    set(x, y, base.map((c) => Math.max(0, Math.min(255, Math.round(c * k)))));
  }
}

/** Quiet a full table's worth of art, cut it to the playfield and write it. */
function finish(img, name) {
  const out = img.data;
  for (let i = 0; i < out.length; i += 4) for (let c = 0; c < 3; c++) out[i + c] = Math.max(0, Math.min(255, Math.round(BG[c] + (out[i + c] - BG[c]) * GAIN)));
  const cut = { w: FW, h: FH, data: Buffer.alloc(FW * FH * 4) };
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const i = (y * FW + x) * 4;
    out.copy(cut.data, i, ((y + FIELD.top) * W + x + FIELD.left) * 4, ((y + FIELD.top) * W + x + FIELD.left + 1) * 4);
    if (x < CORNER && y < CORNER && Math.hypot(x + 0.5 - CORNER, y + 0.5 - CORNER) > CORNER) cut.data[i + 3] = 0;
  }
  writePng(new URL(`../../assets/sprites/${name}.png`, import.meta.url), cut);
  console.log(`wrote assets/sprites/${name}.png`);
}

const floor = cobbles();
finish({ ...floor, data: Buffer.from(floor.data) }, 'table@mortal-realm');

// The table under the Firmament: the fountain niche over the top of the cobbles. The niche image is
// 540 wide, laid from the table's top; its transparent pixels let the cobbles show through.
const nichePath = new URL('garden-table/niche.png', import.meta.url);
if (existsSync(nichePath)) {
  const niche = readPng(nichePath);
  if (niche.w !== W) throw new Error(`niche.png is ${niche.w} wide, expected ${W}`);
  const top = { ...floor, data: Buffer.from(floor.data) };
  for (let y = 0; y < Math.min(niche.h, H); y++) for (let x = 0; x < W; x++) {
    const s = (y * W + x) * 4, a = niche.data[s + 3] / 255;
    if (!a) continue;
    for (let c = 0; c < 3; c++) top.data[s + c] = Math.round(top.data[s + c] * (1 - a) + niche.data[s + c] * a);
  }
  finish(top, 'table@upper-top');
} else {
  console.log('no garden-table/niche.png yet: table@upper-top not written');
}
