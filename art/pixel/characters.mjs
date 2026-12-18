// Builds the climbers' sprites (1x, no pixel resized) from the PixelLab frames in art/pixel/<id>/,
// the head item overlays they share, and where the head is in every frame (src/characterHeads.json).
// The characters and their sprite keys are listed in src/characterList.js.
//
// Side view, for play: states of the "Chibi demon 40" PixelLab character, one per climber ("Diaper
// big", "Xerxes", "Rosalee") and one angel state each ("Angel diaper", "Angel Xerxes", "Angel
// Rosalee"), each folder holding:
// - side-stand.png: the state's east rotation.
// - side-walk-0..3.png: the walking-4-frames template on the state's skeleton.
// - side-leap.png: the original leap frame (stinker/side-leap-bare.png) dressed by PixelLab's image
//   edit (the states' own dives never stretched out).
// - angel-flap-0..3.png: a PixMiniMax flap of the angel state.
// - ball-32.png (not Stinker, whose demon-ball.png came first): the ball, padded to 32 px for
//   PixelLab's edit, dressed, and cut back to 28.
// All are cut from PixelLab's canvases at the same places, so heads and feet sit where the game expects.
//
// Front view, for the title screen: front.png, Stinker's still facing you (Xerxes and Rosalee are
// PixelLab edits of it), and PixMiniMax animations of it (front-<name>-NN.png): an idle loop and the
// extras, each starting and ending on the still. Every title strip of every climber is cut to one
// box, so they all share one art entry size and origin.
//
// Outfit colours aren't separate art: the game recolours the purple at load (src/art.js). Head items
// (halos, spare horns) are drawn here as small overlays, one size for the side view and the ball, one
// for the title, and placed on the head anchor each frame records.
// Run: node art/pixel/characters.mjs
import { writeFileSync } from 'node:fs';
import { readPng, writePng, blank, blit, bbox } from './png.mjs';
import { hornPair } from '../../src/hornArt.js';
import { CHARACTERS } from '../../src/characterList.js';

const OUT = 'assets/sprites';
const pad2 = (i) => String(i).padStart(2, '0');

/** A strip of frames cut from PixelLab canvases at (x, y), w x h each. */
function strip(frames, x, y, w, h) {
  const out = blank(w * frames.length, h);
  frames.forEach((f, i) => blit(f, out, x, y, w, h, i * w, 0));
  return out;
}

const sheets = {};
const fronts = {};
for (const c of CHARACTERS) {
  const load = (n) => readPng(`art/pixel/${c.id}/${n}.png`);
  const k = c.keys;
  // [frames, x, y, w, h]: x, y the frame's top left in PixelLab's canvas
  const side = {
    [k.stand]: [[load('side-stand')], 3, 3, 28, 36],
    [k.walk]: [[0, 1, 2, 3].map((i) => load(`side-walk-${i}`)), 15, 14, 28, 36],
    [k.leap]: [[load('side-leap')], 10, 10, 32, 32],
    [k.angel]: [[0, 1, 2, 3].map((i) => load(`angel-flap-${i}`)), 9, 10, 48, 60],
  };
  if (c.id !== 'stinker') side[k.ball] = [[load('ball-32')], 2, 2, 28, 28];
  for (const [key, [frames, x, y, w, h]] of Object.entries(side)) sheets[key] = { img: strip(frames, x, y, w, h), w, h };
  fronts[k.title] = [...Array(c.idle)].map((_, i) => load(`front-idle-${pad2(i)}`));
  for (const [name, n] of Object.entries(c.extras)) fronts[`${k.title}-${name}`] = [...Array(n)].map((_, i) => load(`front-${name}-${pad2(i)}`));
}

// The title strips, one shared box round every frame of every climber.
function boxOf(frames) {
  let box = [1e9, 1e9, -1, -1];
  for (const f of frames) {
    const b = bbox(f, 0);
    box = [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])];
  }
  return box;
}
const box = boxOf(Object.values(fronts).flat());
const [FX, FY] = [box[0] - 1, box[1] - 1], FW = box[2] - FX + 2, FH = box[3] - FY + 2;
// Stinker's strips were first cut to a box round its own frames alone, with the origin (44, 63), the
// middle of its body, in it: the same point in the shared box is everyone's origin.
const sb = boxOf(Object.entries(fronts).filter(([k]) => k.startsWith('title-demon')).flatMap(([, v]) => v));
for (const [key, frames] of Object.entries(fronts)) sheets[key] = { img: strip(frames, FX, FY, FW, FH), w: FW, h: FH };
console.log(`title box ${FW}x${FH}, origin ${sb[0] - 1 + 44 - FX}, ${sb[1] - 1 + 63 - FY}`);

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
// Skin: the demons' crimson (shadowed top included) or the angel's sky blue. Horns are a duller wine.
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
writeFileSync('src/characterHeads.json', JSON.stringify(heads, null, 1) + '\n');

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
