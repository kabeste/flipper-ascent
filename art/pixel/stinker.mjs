// Builds Stinker's sprites (1x, no pixel resized) from the PixelLab frames in art/pixel/stinker/,
// the item overlays for its head, and where its head is in every frame (src/stinkerHeads.json).
//
// Side view, for play: the "Chibi demon 40" character's "Diaper big" state (a big puffy purple diaper
// drawn as part of the body) and its "Angel diaper" state, animated by PixelLab:
// - demon-stand: side-stand.png, the state's east rotation.
// - demon-walk: side-walk-0..3.png, the walking-4-frames template on the state's skeleton.
// - demon-leap: side-leap.png, the old leap frame with the diaper put on by PixelLab's edit tool
//   (side-leap-bare.png is the frame it was made from; the state's own dive never stretched out).
// - angel: angel-flap-0..3.png, a PixMiniMax flap of the angel state.
// Each is cut from PixelLab's canvas at the same place as the art before it, so the head and feet
// sit where the game expects them.
//
// Front view, for the title screen: front.png, a create_image_pro still of Stinker facing you, and
// PixMiniMax animations of it (front-<name>-NN.png): an idle loop and a smile, a yawn and a blink
// that each start and end on the still. All four strips are cut to one box so they line up.
//
// Diaper colours aren't separate art: the game recolours the purple at load (src/art.js). Head items
// (halos, spare horns) are drawn here as small overlays, one size for the side view and the ball, one
// for the title, and placed on the head anchor each frame records.
// Run: node art/pixel/stinker.mjs
import { writeFileSync } from 'node:fs';
import { readPng, writePng, blank, blit, bbox } from './png.mjs';
import { hornPair } from '../../src/hornArt.js';

const DIR = 'art/pixel/stinker', OUT = 'assets/sprites';
const load = (n) => readPng(`${DIR}/${n}.png`);

/** A strip of frames cut from PixelLab canvases at (x, y), w x h each. */
function strip(frames, x, y, w, h) {
  const out = blank(w * frames.length, h);
  frames.forEach((f, i) => blit(f, out, x, y, w, h, i * w, 0));
  return out;
}

const SIDE = {
  // key: [frames, x, y, w, h] - x, y the frame's top left in PixelLab's canvas
  'demon-stand': [[load('side-stand')], 3, 3, 28, 36],
  'demon-walk': [[0, 1, 2, 3].map((i) => load(`side-walk-${i}`)), 15, 14, 28, 36],
  'demon-leap': [[load('side-leap')], 10, 10, 32, 32],
  angel: [[0, 1, 2, 3].map((i) => load(`angel-flap-${i}`)), 9, 10, 48, 60],
};
const sheets = {};
for (const [key, [frames, x, y, w, h]] of Object.entries(SIDE)) sheets[key] = { img: strip(frames, x, y, w, h), w, h };

// The title strips, one shared box round every frame.
const FRONT = { 'title-demon': ['idle', 5], 'title-demon-smile': ['smile', 9], 'title-demon-yawn': ['yawn', 13], 'title-demon-blink': ['blink', 5] };
const fronts = Object.fromEntries(Object.entries(FRONT).map(([key, [name, n]]) =>
  [key, [...Array(n)].map((_, i) => load(`front-${name}-${String(i).padStart(2, '0')}`))]));
let box = [1e9, 1e9, -1, -1];
for (const f of Object.values(fronts).flat()) {
  const b = bbox(f, 0);
  box = [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])];
}
const [FX, FY] = [box[0] - 1, box[1] - 1], FW = box[2] - FX + 2, FH = box[3] - FY + 2;
for (const [key, frames] of Object.entries(fronts)) sheets[key] = { img: strip(frames, FX, FY, FW, FH), w: FW, h: FH };

for (const [key, s] of Object.entries(sheets)) writePng(`${OUT}/${key}.png`, s.img);

// ---------------------------------------------------------------- where the head is
// The head is the big round mass of skin. Each row's skin is taken as its longest run, small gaps
// (eyes, a mouth) bridged, so arms, tail and wings off to the side don't count. The head's middle is
// the centre of its widest row; its top the first row above that with any skin left (the horns hide much of the crown).
function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
  if (!d) return [0, 0, l];
  const h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, l > 0.5 ? d / (2 - M - m) : d / (M + m), l];
}
// Skin: Stinker's crimson (shadowed top included) or the angel's sky blue. Horns are a duller wine.
const isSkin = (r, g, b) => {
  const [h, s, l] = hsl(r, g, b);
  return l > 0.14 && ((s > 0.5 && (h > 338 || h < 20)) || (s > 0.4 && h > 185 && h < 230 && l > 0.45));
};
function head(img, x0, w, h) {
  const gap = Math.max(3, Math.round(w / 9));
  const rows = [];
  for (let y = 0; y < h; y++) {
    let best = null, a = -1, last = -1e9;
    for (let x = 0; x <= w; x++) {
      const i = (y * img.w + x0 + x) * 4;
      const skin = x < w && img.data[i + 3] > 128 && isSkin(img.data[i], img.data[i + 1], img.data[i + 2]);
      if (!skin) continue;
      if (x - last > gap + 1) a = x;
      last = x;
      if (!best || x - a > best[1] - best[0]) best = [a, x];
    }
    rows.push(best);
  }
  let widest = 0, wy = 0;
  // Only the upper part of the frame: arms raised in a yawn or wings spread can be wider than the head.
  rows.forEach((r, y) => { if (r && y < h * 0.52 && r[1] - r[0] > widest) { widest = r[1] - r[0]; wy = y; } });
  let top = wy;
  while (top > 0 && rows[top - 1] && rows[top - 1][1] - rows[top - 1][0] >= Math.max(2, widest * 0.1)) top--; // horns hide much of the crown
  const [a, b] = rows[wy];
  const cx = Math.round((a + b + 1) / 2), q = Math.round(widest / 4);
  let tip = 0; // the highest pixel over the head (horn tips, or the angel's own halo)
  outer: for (; tip < top; tip++) for (let x = Math.max(0, cx - 2 * q); x < Math.min(w, cx + 2 * q); x++) if (img.data[(tip * img.w + x0 + x) * 4 + 3] > 128) break outer;
  return [cx, top, widest + 1, tip]; // centre x, top y, width, tip y
}
const heads = {};
for (const [key, s] of Object.entries(sheets)) {
  const found = [...Array(s.img.w / s.w)].map((_, f) => head(s.img, f * s.w, s.w, s.h));
  // A frame whose head came out much wider or narrower than the rest (a wing caught with it) takes
  // its neighbour's: the head barely moves within a strip.
  const med = [...found.map((h) => h[2])].sort((a, b) => a - b)[Math.floor((found.length - 1) / 2)];
  const good = (h) => Math.abs(h[2] - med) <= med * 0.2;
  heads[key] = found.map((h, i) => good(h) ? h : found.slice(0, i).reverse().concat(found.slice(i + 1)).find(good) ?? h);
}
heads['demon-ball'] = [head(readPng(`${OUT}/demon-ball.png`), 0, 28, 28)];
writeFileSync('src/stinkerHeads.json', JSON.stringify(heads, null, 1) + '\n');

// ---------------------------------------------------------------- head items
const GOLD = { o: [74, 44, 8], d: [176, 120, 26], m: [242, 193, 78], l: [255, 236, 150] };
// The horn glyph from the HUD icon (src/hornArt.js), in the darker tones of Stinker's own horns.
const HORN = { o: [30, 7, 13], d: [128, 76, 100], f: [84, 38, 60], c: [52, 20, 34], r: [66, 28, 46] };
function canvas(w, h) { return { ...blank(w, h), set(x, y, c) { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; this.data[i + 3] = 255; } }; }

/** A gold ring seen a little from above: rx x ry outside, t wide across and tv deep. Cracked: about
 * a third of it, at the front right, broken away with a jagged end. */
function halo(rx, ry, t, tv, cracked) {
  const w = rx * 2 + 1, h = ry * 2 + 1, c = canvas(w, h), cx = w / 2, cy = h / 2;
  const on = (x, y) => {
    const u = x + 0.5 - cx, v = y + 0.5 - cy;
    if ((u / rx) ** 2 + (v / ry) ** 2 > 1) return false;
    if ((u / (rx - t)) ** 2 + (v / (ry - tv)) ** 2 < 1) return false;
    if (cracked) {
      const ang = Math.atan2(v / ry, u / rx) + (((x * 7 + y * 3) % 3) - 1) * 0.12;
      if (ang > -0.35 && ang < 1.75) return false;
    }
    return true;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y)) continue;
    const edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
    const back = y + 0.5 < cy; // the far side of the ring, in its own light
    c.set(x, y, edge ? (back ? GOLD.d : GOLD.o) : back ? GOLD.m : GOLD.l);
  }
  return c;
}

/** Two extra horns, each the HUD's horn glyph h tall, their bases `spread` apart, leaning outward. */
function horns(h, spread) {
  const rows = hornPair(h);
  const hw = (rows[0].length - Math.max(2, Math.round(h / 8))) / 2; // one horn's width
  const w = spread + hw * 2, c = canvas(w, rows.length);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!HORN[ch]) return;
    if (x < hw) c.set(x, y, HORN[ch]); // the left horn
    else if (x >= row.length - hw) c.set(w - (row.length - x), y, HORN[ch]); // the right one
  }));
  return c;
}

const items = {
  'stinker-gildedHalo': halo(8, 3, 2, 1, false),
  'stinker-crackedHalo': halo(8, 3, 2, 1, true),
  'stinker-spareHorns': horns(6, 5),
  'stinker-gildedHalo-big': halo(24, 7, 5, 3, false),
  'stinker-crackedHalo-big': halo(24, 7, 5, 3, true),
  'stinker-spareHorns-big': horns(24, 40),
};
for (const [key, img] of Object.entries(items)) writePng(`${OUT}/${key}.png`, img);
console.log(Object.entries(sheets).map(([k, s]) => `${k} ${s.w}x${s.h} x${s.img.w / s.w}`).join('\n'));
console.log(Object.entries(items).map(([k, s]) => `${k} ${s.w}x${s.h}`).join('\n'));
console.log('heads', JSON.stringify(Object.fromEntries(Object.entries(heads).map(([k, v]) => [k, v[0]]))));
