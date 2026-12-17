// The Firmament in pale cream stone, after a set of nested stepped arches: an arch of four ribs
// round the golden gate, each rib stepping back into the next, and walls with the same stepped
// profile so the whole table matches.
//
//   node art/pixel/firmament.mjs
//     -> assets/sprites/gate-arch.png, wall@firmament.png, wall-joint@firmament.png
//        and art/pixel/firmament-preview.png
import { writePng, preview, blank, blit } from './png.mjs';

const P = {
  out: '2e2318', // outline, so the pale stone reads against the dark sky
  deep: '7c6248', // the shadow where one rib steps back into the next
  shade: 'b39470',
  mid: 'd6bc96',
  face: 'ead7b5',
  lit: 'f7ead2',
  glint: 'fff8ea',
};
const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
function toImage(grid) {
  const h = grid.length, w = grid[0].length, data = Buffer.alloc(w * h * 4);
  grid.forEach((row, y) => row.forEach((c, x) => {
    if (!c) return;
    const i = (y * w + x) * 4;
    [data[i], data[i + 1], data[i + 2]] = rgb(P[c]);
    data[i + 3] = 255;
  }));
  return { w, h, data };
}
function outline(grid) {
  const out = grid.map((r) => r.slice());
  grid.forEach((row, y) => row.forEach((c, x) => {
    if (c) return;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid[y + dy]?.[x + dx])) out[y][x] = 'out';
  }));
  return out;
}

// Each rib, from the outside in: a bright lip facing you, its face, then a dark step down into
// the next rib. Ribs further in sit deeper, so they're a shade darker.
const RIBS = [5, 4, 4, 4]; // widths, outermost first
const DEPTH = RIBS.reduce((a, b) => a + b, 0);
/** The stone at `d` px in from the outer edge, lit by `light` (-1..1, from the top left). */
function rib(d, light) {
  let k = 0, start = 0;
  while (k < RIBS.length - 1 && d >= start + RIBS[k]) start += RIBS[k++];
  const u = d - start, w = RIBS[k];
  const tones = ['shade', 'mid', 'face', 'lit', 'glint'];
  let t = 3 - k * 0.6 + light * 0.9; // deeper ribs darker; the side facing the light brighter
  if (u === 0) t += 1; // the lip
  if (u === w - 1 && k < RIBS.length - 1) return 'deep'; // stepping back into the next rib
  return tones[Math.max(0, Math.min(tones.length - 1, Math.round(t)))];
}

// ---- The arch round the gate. The opening matches the gate's two leaves: 120 wide, its round
// top 40 above the spring line. Canvas bottom is the gate's floor.
const IN_W = 60, IN_H = 40, SPRING = 100; // half-width, rise, and the spring line's height above the floor
const AW = (IN_W + DEPTH + 2) * 2, AH = SPRING + IN_H + DEPTH + 2;
const cx = AW / 2, sy = AH - SPRING; // centre of the opening, and the spring line, on the canvas
/** How far into the arch (px from its inner edge) a point is, or -1 in the opening. */
function intoArch(x, y) {
  const dx = Math.abs(x + 0.5 - cx);
  if (y + 0.5 >= sy) return dx - IN_W;
  // Grow the opening's ellipse until it passes through the point.
  let lo = -IN_W, hi = DEPTH + 4;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    const v = (dx / (IN_W + m)) ** 2 + ((y + 0.5 - sy) / (IN_H + m)) ** 2;
    if (v > 1) lo = m; else hi = m;
  }
  return lo;
}
const arch = Array.from({ length: AH }, (_, y) => Array.from({ length: AW }, (_, x) => {
  const inn = intoArch(x, y);
  if (inn < 0 || inn >= DEPTH) return null;
  const d = Math.floor(DEPTH - 1 - inn); // from the outer edge in
  // Light from the top left: the left leg and the arch's upper left catch it.
  const left = Math.max(-1, Math.min(1, (cx - x - 0.5) / (IN_W * 0.6))); // fades across the top
  const up = y < sy ? (sy - y) / (IN_H + DEPTH) : 0;
  const light = left * 0.35 + up * 0.5 - 0.15;
  // A fine seam where the curved ribs sit on the legs, as in the photo.
  if (y === sy && d % 4 === 2) return 'shade';
  return rib(d, light);
}));
const archImg = toImage(outline(arch));
writePng(new URL('../../assets/sprites/gate-arch.png', import.meta.url), archImg);

// ---- The wall strip: the same stepped ribs in cross-section, a band either side of a lit crest,
// with a joint every tile so long walls read as laid blocks.
const WW = 32, WH = 20;
const wallGrid = Array.from({ length: WH }, (_, y) => Array.from({ length: WW }, (_, x) => {
  if (y === 0 || y === WH - 1) return null; // room for the outline
  const fromEdge = Math.min(y - 1, WH - 2 - y); // 0 at either edge, 8 at the crest
  const light = 0; // even, since a wall can run either way
  if (x === 0 && fromEdge > 1) return 'shade'; // the joint between blocks
  const d = Math.min(DEPTH - 1, Math.round(fromEdge * (DEPTH - 1) / 8));
  return rib(DEPTH - 1 - d, light);
}));
const wallImg = toImage(outline(wallGrid));
writePng(new URL('../../assets/sprites/wall@firmament.png', import.meta.url), wallImg);

// ---- The joint: a round boss of the same ribs, rings stepping in to a lit centre.
const JW = 28, JR = 12.5;
const joint = Array.from({ length: JW }, (_, y) => Array.from({ length: JW }, (_, x) => {
  const dx = x + 0.5 - JW / 2, dy = y + 0.5 - JW / 2;
  const r = Math.hypot(dx, dy);
  if (r > JR) return null;
  const light = (-dx - dy) / (JR * 1.6);
  return rib(Math.min(DEPTH - 1, Math.floor((JR - r) * DEPTH / JR)), light);
}));
const jointImg = toImage(outline(joint));
writePng(new URL('../../assets/sprites/wall-joint@firmament.png', import.meta.url), jointImg);

// ---- Preview: the arch, a run of wall and a joint, on the Firmament's dark sky.
const PW = AW + 20 + WW * 3, PH = AH;
const sheet = blank(PW, PH);
for (let i = 0; i < sheet.data.length; i += 4) { [sheet.data[i], sheet.data[i + 1], sheet.data[i + 2]] = [16, 14, 30]; sheet.data[i + 3] = 255; }
const stamp = (img, dx, dy) => {
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const s = (y * img.w + x) * 4;
    if (!img.data[s + 3]) continue;
    img.data.copy(sheet.data, ((dy + y) * PW + dx + x) * 4, s, s + 4);
  }
};
stamp(archImg, 0, 0);
for (let k = 0; k < 3; k++) stamp(wallImg, AW + 20 + k * WW, 10);
stamp(jointImg, AW + 20 + 2, 40);
preview(sheet, 4, new URL('./firmament-preview.png', import.meta.url));
console.log(`wrote gate-arch.png (${AW} x ${AH}), wall@firmament.png, wall-joint@firmament.png and art/pixel/firmament-preview.png`);
