// Sprites for the shop items, each at two sizes, both 1x: a large one for the shop cards and a
// small one for the HUD's item slots and the title screen's note.
// - Springheel Shorts: golden shorts with steel springs coiled round the legs, like the plungers.
// node art/pixel/items.mjs
import { writePng } from './png.mjs';
import { HORN_COLORS, hornPair } from '../../src/hornArt.js';

const P = {
  out: '0b070d',
  gold0: '6e4a16', gold1: 'c99a3a', gold2: 'f2c14e', gold3: 'fff0b0',
  iron0: '1e1620', iron1: '3a2f40', iron2: '6a5c78', iron3: 'b8acc8',
  blue0: '1f5a78', blue1: '3a9ccc', blue2: '7fe8ff', blue3: 'd8faff',
  glow: 'fff1c4',
};
const GOLD = ['gold0', 'gold1', 'gold2', 'gold3'];
const BLUE = ['blue0', 'blue1', 'blue2', 'blue3'];
const rgb = (hex) => [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
const alphaOf = (hex) => (hex.length > 6 ? parseInt(hex.slice(6, 8), 16) : 255); // 8-digit colours are see-through

/** A grid of colour names, with a dark outline round whatever is drawn. */
function grid(w, h, paint) {
  const g = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => paint(x, y)));
  const out = g.map((row) => row.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (g[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx])) out[y][x] = 'out';
  }
  return out;
}

function toImage(g) {
  const h = g.length, w = g[0].length, data = Buffer.alloc(w * h * 4);
  g.forEach((row, y) => row.forEach((c, x) => {
    if (!c) return;
    const i = (y * w + x) * 4;
    [data[i], data[i + 1], data[i + 2]] = rgb(P[c]);
    data[i + 3] = alphaOf(P[c]);
  }));
  return { w, h, data };
}

/**
 * Springheel Shorts on a w x h canvas: a gold waistband with a rivet, two legs flaring a little,
 * lit from the top left, and `coils` steel spring loops round each leg's lower half.
 */
function shorts(w, h, coils, [c0, c1, c2, c3] = GOLD, long = false) {
  const pad = h > 20 ? 3 : 2; // room for the springs and the outline
  const L = pad, R = w - 1 - pad, T = 1, B = h - 2;
  const X = (u) => L + u * (R - L), Y = (v) => T + v * (B - T);
  const band = [Y(0), Y(long ? 0.12 : 0.18)]; // the waistband
  const seat = Y(long ? 0.3 : 0.42); // the legs part below here
  const hem = Y(1);
  const legs = (y) => {
    const t = Math.max(0, (y - band[0]) / (hem - band[0]));
    const outer = (long ? 0.04 : 0.07) * Math.min(1, t * 1.6) - 0.03; // narrow at the waist, out at the hips
    const gap = y < seat ? 0 : 0.035 + (long ? 0.045 : 0.075) * ((y - seat) / (hem - seat));
    return [[X(0.05 - outer), X(0.5 - gap)], [X(0.5 + gap), X(0.95 + outer)]];
  };
  // The springs: loops round the lower legs, each tilted like a helix (lower on the right), the
  // front of the loop thick and lit, the back a thin dark line rising the other way between them.
  const top = Y(0.5), span = hem - top;
  const step = span / Math.max(1, coils);
  const thick = Math.max(1, Math.round(h / 24));
  const spring = (cx, cy, l0, l1) => {
    const u = (cx - l0) / (l1 - l0); // 0 at the leg's left side, 1 at its right
    const rel = cy - top;
    if (rel < 0 || rel > span) return null;
    const k = Math.floor(rel / step), f = rel - k * step; // which loop, and how far into it
    const front = f - u * step * 0.45; // front of the loop slopes down to the right
    if (front >= 0 && front < thick + 0.5) return cx < l0 || cx > l1 ? 'iron1' : front < 1 ? 'iron3' : 'iron2';
    const back = f - (1 - u) * step * 0.45 - step * 0.5; // the back slopes the other way, behind
    if (back >= 0 && back < 0.9 && cx >= l0 && cx <= l1) return 'iron1';
    return null;
  };
  const paint = (x, y) => {
    const cx = x + 0.5, cy = y + 0.5;
    if (cy < band[0] || cy > hem + 0.5) return null;
    const [[a0, a1], [b0, b1]] = legs(cy);
    for (const [l0, l1] of coils ? [[a0, a1], [b0, b1]] : []) {
      if (cx >= l0 - 1.6 && cx <= l1 + 1.6) { const c = spring(cx, cy, l0, l1); if (c) return c; }
    }
    const inA = cx >= a0 && cx <= a1, inB = cx >= b0 && cx <= b1;
    if (!inA && !inB) return null;
    if (cy < band[1]) {
      // Waistband: a lit top edge, a darker underside, and a rivet in the middle.
      if (Math.abs(cx - X(0.5)) < Math.max(0.6, w / 34) && Math.abs(cy - (band[0] + band[1]) / 2) < Math.max(0.6, h / 34)) return c3;
      if (cy - band[0] < 1.1) return c3;
      return band[1] - cy < 1.2 ? c0 : c1;
    }
    const [l0, l1] = inA ? [a0, a1] : [b0, b1];
    const fromLeft = cx - l0, fromRight = l1 - cx;
    if (hem - cy < Math.max(1, h / 18)) return c1; // the cuff
    // Lit from the top left: a bright edge down each leg's left, shadow down its right, and a fold
    // shadow running down from the crotch.
    if (fromLeft < Math.max(1, w / 20)) return c3;
    if (fromRight < Math.max(1, w / 16)) return c1;
    if (cy < seat && Math.abs(cx - X(0.5)) < 0.6 && cy > seat - (seat - band[1]) * 0.5) return c1;
    return c2;
  };
  return toImage(grid(w, h, paint));
}

/**
 * A halo: a gold ring seen from a little above, lit along its front. `missing` is the share of the
 * ring broken away (at the front right), with jagged ends and a crack in what's left; a whole halo
 * gets a few glints of light round it.
 */
function halo(w, h, missing) {
  const cx = (w - 1) / 2, cy = (h - 1) / 2;
  const rx = w / 2 - 3, ry = h / 2 - 3, t = Math.max(1.6, w / 11); // ring thickness across the middle
  const gapAt = 0.35; // where the break is centred, in radians (front right)
  const gap = missing * Math.PI; // half the gap's angle
  const paint = (x, y) => {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const k = t / Math.min(rx, ry) * 0.5;
    if (Math.abs(r - 1) > k) return null;
    if (missing) {
      // The break, with ragged ends: each pixel's own cut-off shifts a little.
      const d = Math.abs(Math.atan2(Math.sin(a - gapAt), Math.cos(a - gapAt)));
      const cut = gap + (((x * 7 + y * 13) % 5) - 2) * 0.06;
      if (d < cut) return null;
      if (d < cut + 0.12) return 'gold0'; // the snapped end, dark where it broke
      // A crack across the ring on the far side.
      const crack = Math.abs(Math.atan2(Math.sin(a + 2.3), Math.cos(a + 2.3)));
      if (crack < 0.05 + (y % 2) * 0.03) return 'gold0';
    }
    // The front (lower half) catches the light; the back (upper half) is in shadow. The ring's
    // outer edge is brighter than its inner edge.
    const front = dy > 0;
    const outer = r > 1;
    if (front) return outer ? (Math.abs(dx) < 0.55 ? 'gold3' : 'gold2') : 'gold1';
    return outer ? 'gold1' : 'gold0';
  };
  const g = grid(w, h, paint);
  const set = (x, y, c) => { if (g[y] && x >= 0 && x < w && (!g[y][x] || g[y][x] === 'out')) g[y][x] = c; };
  if (!missing) {
    // Glints of holy light on the whole halo: little four-pointed stars.
    const arm = w > 30 ? 2 : 1;
    for (const [u, v] of [[0.2, 0.12], [0.86, 0.3], [0.62, 0.9]]) {
      const x = Math.round(u * (w - 1)), y = Math.round(v * (h - 1));
      g[y][x] = 'glow';
      for (let k = 1; k <= arm; k++) for (const [ox, oy] of [[k, 0], [-k, 0], [0, k], [0, -k]]) if (g[y + oy]) g[y + oy][x + ox] = k === arm ? 'gold2' : 'glow';
    }
  } else if (w > 30) {
    // A shard that broke off, tumbling just below the break.
    const sx = Math.round(cx + Math.cos(gapAt) * rx) + 1, sy = Math.round(cy + Math.sin(gapAt) * ry) + 4;
    [[0, 0, 'gold2'], [1, 0, 'gold3'], [2, 1, 'gold1'], [1, 1, 'gold2'], [0, 1, 'gold1']].forEach(([ox, oy, c]) => set(sx + ox, sy + oy, c));
    [[-1, 0], [-1, 1], [0, -1], [1, -1], [2, 0], [3, 1], [0, 2], [1, 2], [2, 2]].forEach(([ox, oy]) => set(sx + ox, sy + oy, 'out'));
  }
  return toImage(g);
}

/**
 * The Spare Horns: the demon's own two horns (src/hornArt.js, modelled on its head sprite), with a
 * warm backlight glowing round them so they read on the dark HUD and cards.
 */
function horns(h) {
  const rows = hornPair(h);
  const pad = h > 20 ? 3 : 2;
  const w = rows[0].length + pad * 2, hh = rows.length + pad * 2;
  const g = Array.from({ length: hh }, (_, y) => Array.from({ length: w }, (_, x) => {
    const c = rows[y - pad]?.[x - pad];
    return c && c !== '.' ? `horn-${c}` : null;
  }));
  // Rings of see-through amber light outside the outline, fading outward, so the horns glow from
  // behind on whatever they sit on.
  for (const [ring, color] of (h > 20 ? [[1, 'back2'], [2, 'back1'], [3, 'back0']] : [[1, 'back2'], [2, 'back0']])) {
    const before = g.map((row) => row.slice());
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      if (before[y][x]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => before[y + dy]?.[x + dx])) g[y][x] = color;
    }
    if (ring === 1) continue;
  }
  return toImage(g);
}
for (const [k, v] of Object.entries(HORN_COLORS)) P[`horn-${k}`] = v.toString(16).padStart(6, '0');
P.back2 = 'ff8a1f90';
P.back1 = 'ff8a1f50';
P.back0 = 'ff8a1f22';

const out = (name, img) => writePng(new URL(`../../assets/sprites/${name}.png`, import.meta.url), img);
// Each item: its shop-card sprite and its small one.
/**
 * A diaper, the way Stinker wears them: seen from the front, rounded along the top, puffy, with
 * leg openings curving up to a narrow crotch. Lit from the top left. `emblem` adds a small gold
 * hourglass on the front (the Timeless diaper, to tell it from the plain blue one).
 */
function diaper(w, h, [c0, c1, c2, c3], emblem = false) {
  const r = Math.max(2, Math.round(w * 0.14)); // the rounded top corners
  // The leg openings: ellipses cut up from each bottom corner, leaving a narrow crotch between.
  const lx = w * 0.29, ly = h * 0.46;
  const cx = (w - 1) / 2;
  const inside = (x, y) => {
    if (y < 1 || y > h - 2 || x < 1 || x > w - 2) return false;
    const dx = Math.abs(x - cx), hw = w / 2 - 1;
    if (y < r + 1 && dx > hw - r && Math.hypot(dx - (hw - r), r + 1 - y) > r) return false;
    for (const ox of [0.5, w - 1.5]) if (((x - ox) / lx) ** 2 + ((y - (h - 1.5)) / ly) ** 2 < 1) return false;
    return true;
  };
  const g = grid(w, h, (x, y) => {
    if (!inside(x, y)) return null;
    // Puffy: brightest toward the top left, rounding off darker at every edge.
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !inside(x + a, y + b)).length;
    const d = Math.hypot((x - w * 0.3) / w, (y - h * 0.25) / h);
    let t = 3.1 - d * 3.2 - edge * 0.9;
    // The cuff round each leg opening, a shade darker.
    for (const ox of [0.5, w - 1.5]) if (((x - ox) / (lx + 1.6)) ** 2 + ((y - (h - 1.5)) / (ly + 1.6)) ** 2 < 1) t -= 0.7;
    return [c0, c1, c2, c3][Math.max(0, Math.min(3, Math.round(t)))];
  });
  if (emblem) {
    // A little gold hourglass, centred on the front.
    const ex = Math.round(cx), ey = Math.round(h * 0.36), k = w > 30 ? 3 : 2;
    for (let i = -k; i <= k; i++) {
      const span = Math.abs(i);
      for (let j = -span; j <= span; j++) {
        const yy = ey + i, xx = ex + j;
        if (g[yy]?.[xx] && g[yy][xx] !== 'out') g[yy][xx] = Math.abs(i) === k ? 'gold1' : i < 0 ? 'gold3' : 'gold2';
      }
    }
  }
  return toImage(g);
}

// Xerxes' and Rosalee's legs items are suits and dresses (src/characterList.js), the same colours.
P.shirt0 = '9a90b0'; P.shirt1 = 'f4f0fa';
P.tie0 = '4a7fa8'; P.tie1 = 'a8dcf4';
P.pink0 = 'b0406a'; P.pink1 = 'ff9ac4';

/** A small gold hourglass drawn into grid g at (ex, ey), k rows each half: the Timeless mark. */
function hourglassMark(g, ex, ey, k) {
  for (let i = -k; i <= k; i++) {
    const span = Math.abs(i);
    for (let j = -span; j <= span; j++) {
      const yy = ey + i, xx = ex + j;
      if (g[yy]?.[xx] && g[yy][xx] !== 'out') g[yy][xx] = Math.abs(i) === k ? 'gold1' : i < 0 ? 'gold3' : 'gold2';
    }
  }
}

/** Shade: brightest toward the top left, darker to the right and at every edge. */
function tone([c0, c1, c2, c3], x, y, w, h, edge, bias = 0) {
  const d = Math.hypot((x - w * 0.3) / w, (y - h * 0.2) / h);
  return [c0, c1, c2, c3][Math.max(0, Math.min(3, Math.round(3.1 - d * 3 - edge * 0.8 + bias)))];
}

/**
 * Xerxes' suit, seen from the front: a jacket with sleeves to the cuffs, a white shirt and tie in
 * the V of the lapels, and trousers below with a gap between the legs.
 */
function suit(w, h, cols, emblem = false) {
  const cx = (w - 1) / 2, top = 1, hem = Math.round(h * 0.58), foot = h - 2;
  const vDepth = Math.round(h * 0.34); // the V of the lapels
  const inside = (x, y) => {
    if (y < top || y > foot || x < 1 || x > w - 2) return false;
    const dx = Math.abs(x - cx);
    if (y <= hem) return dx <= w / 2 - 1 - (y < top + 2 ? 1 : 0); // shoulders round off a little
    const gap = Math.max(0.6, w * 0.05 + (y - hem) * 0.04); // the trouser legs part
    return dx >= gap && dx <= w * 0.36;
  };
  const sleeve = Math.max(2, Math.round(w * 0.16)); // the arms, down each side of the jacket
  const g = grid(w, h, (x, y) => {
    if (!inside(x, y)) return null;
    const dx = Math.abs(x - cx);
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !inside(x + a, y + b)).length;
    if (y <= hem) {
      if (y >= hem - 1 && dx > w / 2 - 1 - sleeve) return 'shirt1'; // the shirt cuffs below the sleeves
      const v = (1 - (y - top) / vDepth) * w * 0.24; // the shirt shows in the V
      if (y - top < vDepth && dx < v) {
        if (dx <= (w > 20 ? 1 : 0.5) && y > top) return y - top < 2 ? 'tie0' : 'tie1';
        return y === top ? 'shirt0' : 'shirt1';
      }
      if (y - top < vDepth && dx < v + (w > 20 ? 2 : 1)) return cols[1]; // the lapels, a shade darker
      if (Math.abs(dx - (w / 2 - 1 - sleeve)) < 0.6) return cols[0]; // where sleeve meets body
    }
    return tone(cols, x, y, w, h, edge);
  });
  if (emblem) hourglassMark(g, Math.round(cx + w * 0.18), Math.round(h * 0.42), w > 20 ? 2 : 1);
  return toImage(g);
}

/**
 * Rosalee's dress, seen from the front: thin straps over the shoulders, a fitted bodice, and a long
 * skirt flaring to a rounded hem, scattered with small pink flowers.
 */
function dress(w, h, cols, emblem = false) {
  const cx = (w - 1) / 2, strapTop = 1, bodice = Math.round(h * 0.2), waist = Math.round(h * 0.4), hem = h - 2;
  const half = (y) => {
    if (y < bodice) return 0;
    if (y <= waist) return w * 0.2 + (waist - y) * 0.04 * w / 10; // a touch wider at the bust
    const t = (y - waist) / (hem - waist);
    return w * 0.2 + t ** 0.8 * (w * 0.47 - w * 0.2);
  };
  const strapX = w * 0.15;
  const inside = (x, y) => {
    if (y < strapTop || y > hem || x < 1 || x > w - 2) return false;
    const dx = Math.abs(x - cx);
    if (y < bodice) return Math.abs(dx - strapX) < 0.6; // the straps
    if (y === hem && dx > half(y) - 2) return false; // round off the hem's corners
    return dx <= half(y);
  };
  const g = grid(w, h, (x, y) => {
    if (!inside(x, y)) return null;
    if (y < bodice) return cols[1];
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !inside(x + a, y + b)).length;
    // Folds: darker lines running down the skirt.
    const fold = y > waist + 2 && Math.abs(((x - cx) / (half(y) / 2.5)) % 1) < 0.1 ? -0.7 : 0;
    return tone(cols, x, y, w, h, edge, fold);
  });
  // Small pink flowers, scattered over the skirt.
  const big = w > 20;
  for (let i = 0; i < (big ? 9 : 4); i++) {
    // An R2 sequence: evenly spread, with no rows or diagonals.
    const t = (i * 0.7548777 + 0.5) % 1, y = Math.round(waist + 2 + ((i * 0.5698403 + 0.5) % 1) * (hem - waist - 4));
    const x = Math.round(cx + (t * 2 - 1) * (half(y) - 2));
    const put = (xx, yy, c) => { if (g[yy]?.[xx] && g[yy][xx] !== 'out') g[yy][xx] = c; };
    put(x, y, big ? 'gold3' : 'pink1');
    if (big) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + a, y + b, 'pink1');
  }
  if (emblem) hourglassMark(g, Math.round(cx), waist - (big ? 3 : 2), big ? 2 : 1);
  return toImage(g);
}

const ITEMS = {
  // The legs items are diapers in their colours: gold springs, blue slows time.
  springheelShorts: [diaper(46, 34, GOLD), diaper(22, 16, GOLD)],
  hourglassShorts: [diaper(46, 34, BLUE), diaper(22, 16, BLUE)],
  timelessTrousers: [diaper(46, 34, BLUE, true), diaper(22, 16, BLUE, true)],
  'springheelShorts-suit': [suit(32, 40, GOLD), suit(16, 20, GOLD)],
  'hourglassShorts-suit': [suit(32, 40, BLUE), suit(16, 20, BLUE)],
  'timelessTrousers-suit': [suit(32, 40, BLUE, true), suit(16, 20, BLUE, true)],
  'springheelShorts-dress': [dress(34, 42, GOLD), dress(17, 21, GOLD)],
  'hourglassShorts-dress': [dress(34, 42, BLUE), dress(17, 21, BLUE)],
  'timelessTrousers-dress': [dress(34, 42, BLUE, true), dress(17, 21, BLUE, true)],
  gildedHalo: [halo(48, 26, 0), halo(24, 14, 0)],
  crackedHalo: [halo(48, 26, 0.27), halo(24, 14, 0.27)],
  spareHorns: [horns(30), horns(14)],
};
for (const [id, [big, small]] of Object.entries(ITEMS)) {
  out(`item-${id}`, big);
  out(`item-${id}-small`, small);
}

// Preview: each item's two sizes side by side, the big one at 6x and the small at 12x, on the
// shop card's colour.
const Z = 6, Z2 = 12, CELL_W = 48 * Z + 16 + 26 * Z2 + 16, CELL_H = 54 * Z + 16;
const rows = Object.values(ITEMS);
const prev = { w: CELL_W, h: CELL_H * rows.length, data: Buffer.alloc(CELL_W * CELL_H * rows.length * 4) };
const bg = [0x14, 0x0c, 0x22];
for (let i = 0; i < prev.data.length; i += 4) { [prev.data[i], prev.data[i + 1], prev.data[i + 2]] = bg; prev.data[i + 3] = 255; }
rows.forEach(([big, small], r) => {
  for (const [img, z, ox] of [[big, Z, 8], [small, Z2, 8 + 48 * Z + 16]]) {
    for (let y = 0; y < img.h * z; y++) for (let x = 0; x < img.w * z; x++) {
      const s2 = (Math.floor(y / z) * img.w + Math.floor(x / z)) * 4;
      if (!img.data[s2 + 3]) continue;
      const d = ((r * CELL_H + 8 + y) * CELL_W + ox + x) * 4;
      const a = img.data[s2 + 3] / 255; // blend see-through pixels over the card
      for (let c = 0; c < 3; c++) prev.data[d + c] = Math.round(prev.data[d + c] * (1 - a) + img.data[s2 + c] * a);
    }
  }
});
writePng(new URL('./items-preview.png', import.meta.url), prev);
console.log(`wrote ${Object.keys(ITEMS).map((id) => `item-${id}`).join(', ')} (and -small), and art/pixel/items-preview.png`);
