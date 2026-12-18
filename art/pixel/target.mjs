// Drop targets for the tables below the Firmament (which has its golden shields): a stone block
// with a glowing ember crack for the Inferno and the tables above it, and an iron-banded wooden
// block for Mortal Realm and the tables above it. Drawn lying flat, 40 x 12, the length of one
// target; the game turns each to its target's angle.
//
//   node art/pixel/target.mjs  -> assets/sprites/target@inferno.png, target@mortal-realm.png
//                                 and art/pixel/target-preview.png
import { writePng, preview } from './png.mjs';

const W = 40, H = 12;
const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

// The block: 2 px in at each end, so a bank of four reads as four pieces, with bevelled corners.
const inside = (x, y) => x >= 2 && x <= W - 3 && y >= 1 && y <= H - 2 && !((x === 2 || x === W - 3) && (y === 1 || y === H - 2));
// Light from above: top edge bright, bottom edge dark, so it reads the same turned either way up.
const band = (y) => (y === 1 ? 3 : y === 2 ? 2 : y === H - 2 ? 0 : y === H - 3 ? 1 : 1.6);

function stone() {
  const S = ['2a2230', '4a4252', '6e6878', '9a94a4'];
  return (x, y) => {
    if (!inside(x, y)) return null;
    let t = band(y) + (hash(x, y) - 0.5) * 0.8; // grainy stone
    if (x === 2 || x === W - 3) t -= 0.7; // shaded ends
    // A jagged crack across the middle, glowing like the braziers.
    const crackY = 6 + Math.round(Math.sin(x * 0.9) * 1.2 + (x > 20 ? 1 : 0));
    if (x >= 6 && x <= W - 7 && y === crackY) return hash(x, 3) < 0.25 ? 'ffe08a' : 'ff8a1f';
    if (x >= 6 && x <= W - 7 && Math.abs(y - crackY) === 1 && hash(x, y, 2) < 0.35) return 'a8401a';
    return S[Math.max(0, Math.min(3, Math.round(t)))];
  };
}

function wood() {
  const Wd = ['3e2413', '5a361c', '7a4a26', '9a6234', 'c08850'];
  const I = ['1e1620', '3a2f40', '6a5c78', 'b8acc8'];
  const straps = [[7, 9], [W - 10, W - 8]];
  return (x, y) => {
    if (!inside(x, y)) return null;
    const strap = straps.some(([a, b]) => x >= a && x <= b);
    if (strap) {
      if ((x === straps[0][0] + 1 || x === straps[1][0] + 1) && y === 6) return I[3]; // a rivet
      return I[Math.max(0, Math.min(3, Math.round(band(y) * 0.8 + (x % 3 === 0 ? -0.3 : 0.3))))];
    }
    // Grain: wavy lines running the length, and a knot.
    let t = band(y) * 1.1 + 0.6;
    if (Math.round(4 + Math.sin(x * 0.35) * 1.2) === y || Math.round(8 + Math.sin(x * 0.3 + 2) * 1) === y) t -= 1;
    if (Math.hypot(x - 23, y - 6) < 1.6) t = 0.5;
    if (x === 2 || x === W - 3) t -= 0.8;
    return Wd[Math.max(0, Math.min(4, Math.round(t)))];
  };
}

function render(paint, outline) {
  const data = Buffer.alloc(W * H * 4);
  const cells = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => paint(x, y)));
  cells.forEach((row, y) => row.forEach((c, x) => {
    if (!c && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cells[y + dy]?.[x + dx])) c = outline;
    if (!c) return;
    const i = (y * W + x) * 4;
    [data[i], data[i + 1], data[i + 2]] = rgb(c);
    data[i + 3] = 255;
  }));
  return { w: W, h: H, data };
}

const out = {
  inferno: render(stone(), '120c14'),
  'mortal-realm': render(wood(), '1a0f08'),
};
for (const [table, img] of Object.entries(out)) writePng(new URL(`../../assets/sprites/target@${table}.png`, import.meta.url), img);
const both = { w: W, h: H * 2 + 2, data: Buffer.alloc(W * (H * 2 + 2) * 4) };
out.inferno.data.copy(both.data, 0);
out['mortal-realm'].data.copy(both.data, W * (H + 2) * 4);
preview(both, 8, new URL('./target-preview.png', import.meta.url));
console.log('wrote target@inferno.png, target@mortal-realm.png and art/pixel/target-preview.png');
