// Builds the floors of the lower tables (1x, no pixel resized) from three PixelLab bands: the niche
// and gargoyles (top, 420 tall), a ledge and blank plaque (middle, 280), plain stone (bottom, 260).
// - table@lower-top.png, the floor just below Mortal Realm: all three bands stacked.
// - table@inferno.png, the Inferno and the floor above it: the bottom band tiled upward. Only the
//   lowest tile, round the flippers, keeps its fire glow.
// Each is laid out over the whole 540 x 960 table, quieted (contrast pulled toward the game's
// background colour, a faint warmth at the bottom), then cut to the playfield: 500 x 940 from the
// walls' top left, with the rounded top-left corner left clear. The game mirrors it for tables whose
// rounded corner is on the right.
// The bands, as PixelLab made them, are in art/pixel/inferno-table/. Run: node art/pixel/inferno-table.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';

const W = 540, H = 960; // the whole table
const FIELD = { left: 20, top: 20 }; // FIELD in src/constants.js
const FW = 500, FH = 940; // the playfield, from the walls' top left to the table's foot
const CORNER = 200; // radius of the rounded top corners (src/tables.js)
const BG = [10, 6, 18]; // COLORS.bg
const GAIN = 0.6; // how much of the art's contrast survives
const WARM_FROM = 760; // where the fire-lit tint starts, fading in to the bottom

function readPng(path) {
  const b = readFileSync(path);
  let p = 8, w, h, ct, idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || (ct !== 2 && ct !== 6)) throw new Error(`${path}: needs 8-bit RGB(A)`); }
    else if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const ch = ct === 6 ? 4 : 3, stride = w * ch, raw = inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(w * h * 4), cur = Buffer.alloc(stride), prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    raw.copy(cur, 0, y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? cur[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let v = cur[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) { cur.copy(out, (y * w + x) * 4, x * ch, x * ch + 3); out[(y * w + x) * 4 + 3] = 255; }
    cur.copy(prev);
  }
  return { w, h, data: out };
}

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(type), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function writePng(path, w, h, rgba) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}


const bands = Object.fromEntries(['top', 'middle', 'bottom'].map((band) => {
  const img = readPng(new URL(`inferno-table/${band}.png`, import.meta.url));
  if (img.w !== W) throw new Error(`${band}.png is ${img.w} wide, expected ${W}`);
  return [band, img];
}));

/** Rows of `img` from y0 to y1, copied into `out` starting at row `at` (rows outside the table are skipped). */
function paste(out, img, at, y0 = 0, y1 = img.h) {
  for (let y = y0; y < y1; y++) {
    const ty = at + y - y0;
    if (ty >= 0 && ty < H) img.data.copy(out, ty * W * 4, y * W * 4, (y + 1) * W * 4);
  }
}

/**
 * The bottom band without its fire glow, for tiles higher up. The glow is a slow brightening
 * toward the band's foot, so each row is scaled by how far its neighbourhood (a brick or so either
 * way, so mortar lines stay dark) drifts from the band's unlit upper part.
 */
function unlit(img) {
  const mean = (y0, y1) => {
    const m = [0, 0, 0];
    for (let y = Math.max(0, y0); y < Math.min(img.h, y1); y++) for (let x = 0; x < img.w; x++) for (let c = 0; c < 3; c++) m[c] += img.data[(y * img.w + x) * 4 + c];
    const n = (Math.min(img.h, y1) - Math.max(0, y0)) * img.w;
    return m.map((v) => v / n);
  };
  const ref = mean(40, 150);
  const out = { ...img, data: Buffer.from(img.data) };
  for (let y = 130; y < img.h; y++) {
    const here = mean(y - 30, y + 30);
    const k = ref.map((r, c) => r / here[c]);
    for (let x = 0; x < img.w; x++) for (let c = 0; c < 3; c++) {
      const i = (y * img.w + x) * 4 + c;
      out.data[i] = Math.max(0, Math.min(255, Math.round(img.data[i] * k[c])));
    }
  }
  return out;
}

/** Quiet a full table's worth of art, cut it to the playfield and write it. */
function finish(out, name) {
  for (let y = 0; y < H; y++) {
    const t = Math.max(0, (y - WARM_FROM) / (H - WARM_FROM)); // 0 above the warm zone, 1 at the bottom
    const warm = [1 + 0.35 * t, 1 + 0.06 * t, 1 - 0.25 * t];
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) out[i + c] = Math.max(0, Math.min(255, Math.round((BG[c] + (out[i + c] - BG[c]) * GAIN) * warm[c])));
    }
  }
  const cut = Buffer.alloc(FW * FH * 4);
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      const i = (y * FW + x) * 4;
      out.copy(cut, i, ((y + FIELD.top) * W + x + FIELD.left) * 4, ((y + FIELD.top) * W + x + FIELD.left + 1) * 4);
      // Clear outside the rounded corner; the wall is drawn over the edge.
      if (x < CORNER && y < CORNER && Math.hypot(x + 0.5 - CORNER, y + 0.5 - CORNER) > CORNER) cut[i + 3] = 0;
    }
  }
  writePng(new URL(`../../assets/sprites/${name}.png`, import.meta.url), FW, FH, cut);
  console.log(`wrote assets/sprites/${name}.png`);
}

// The floor just below Mortal Realm: niche, plaque, plain stone.
const top = Buffer.alloc(W * H * 4);
paste(top, bands.top, 0);
paste(top, bands.middle, 420);
paste(top, bands.bottom, 700);
finish(top, 'table@lower-top');

// The other lower floors: plain stone all the way up, glowing only at the foot.
const tiled = Buffer.alloc(W * H * 4);
const plain = unlit(bands.bottom);
paste(tiled, bands.bottom, H - bands.bottom.h);
for (let at = H - 2 * bands.bottom.h; at > -bands.bottom.h; at -= bands.bottom.h) paste(tiled, plain, at);
finish(tiled, 'table@inferno');
