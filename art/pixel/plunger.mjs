// The launcher: a gold plunger head on a gold rod, a coiled steel spring round the rod, and a
// gold mount at the bottom, in the brazier's golds. Separate pieces, so the game can squeeze the
// spring by spacing its coils rather than stretching pixels. Shown at 1x.
// node art/pixel/plunger.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const P = {
  outline: '0b070d',
  gold0: '6e4a16',
  gold1: 'c99a3a',
  gold2: 'f2c14e',
  gold3: 'fff0b0',
  iron0: '1e1620',
  iron1: '3a2f40',
  iron2: '6a5c78',
  iron3: 'b8acc8',
};
const rgba = (hex) => (hex ? [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 255] : [0, 0, 0, 0]);

// ---- Head: 24 x 10. A shallow cup the ball sits in, a riveted band, and a neck onto the rod.
const HEAD = [
  '..oooooo........oooooo..',
  '.o333322oooooooo222221o.',
  'o32222221111111122222210',
  'o2r2222222222222222r2210',
  'o21222222222222222212100',
  'o11111111111111111111100',
  '.o000000000000000000000o',
  '..oooooo11221100oooooo..',
  '.......o12221100o.......',
  '.......o12221100o.......',
];
// ---- Rod: 4 wide, repeating every 8 rows.
const ROD = ['o210', 'o210', 'o210', 'o310', 'o210', 'o210', 'o210', 'o200'];
// ---- One coil of the spring: 20 x 8, a loop of steel tilted like a helix (lower on the left).
// The back of the loop is dark and thin and leaves a gap where the rod passes in front of it; the
// front is thick and lit. Stacked close, the coils read as one spring.
const COIL = (() => {
  const W = 20;
  const H = 8;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x, y, c) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const rank = { '.': 0, a: 1, b: 2, c: 3, d: 4 };
    if (rank[c] > rank[g[y][x]]) g[y][x] = c;
  };
  for (let i = 0; i < 400; i++) {
    const t = (i / 400) * Math.PI * 2;
    const x = 9.5 + 9.2 * Math.cos(t);
    const y = 3.2 + 1.8 * Math.sin(t) + (9.5 - x) * 0.14;
    const px = Math.floor(x);
    const py = Math.round(y);
    if (Math.sin(t) < 0) {
      if (px < 8 || px > 11) set(px, py, 'a'); // the back, behind the rod
    } else {
      // The front: lit along its upper edge, a dark underside below it.
      set(px, py, Math.cos(t) < -0.2 ? 'c' : 'd');
      set(px, py + 1, 'b');
    }
  }
  return g.map((r) => r.join(''));
})();
// ---- Mount at the bottom: 26 x 6.
const BASE = [
  '.ooooooooooooooooooooooo..',
  'o33222222222222222222221o.',
  'o2r222222222222222222r21o.',
  'o11111111111111111111110o.',
  'o00000000000000000000000o.',
  '.ooooooooooooooooooooooo..',
];
const KEY = { o: P.outline, 0: P.gold0, 1: P.gold1, 2: P.gold2, 3: P.gold3, r: P.gold3, a: P.iron1, b: P.iron1, c: P.iron2, d: P.iron3, '.': null };
const pix = (rows) => (x, y) => rgba(KEY[rows[y][x]]);

// ---- PNG writing ------------------------------------------------------------------------------
const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixel(x, y);
      const i = y * (width * 4 + 1) + 1 + x * 4;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// The doorway comes in two layers so the demon walks through it: the back (the arch, the
// opening and the jamb it passes first) behind the demon, and the jamb it passes second in front.
// Two frames each: 0 for an exit on the right (the demon walks right, so the right jamb is in
// front), 1 for an exit on the left.
const frontJamb = (x, y, f) => y >= SPRING && (f === 0 ? x >= DW - 5 : x < 5);
const sheet = (pick) => png(DW * 2, DH, (x, y) => {
  const f = Math.floor(x / DW);
  const lx = x % DW;
  return rgba(pick(lx, y, f) ? doorway(lx, y) : null);
});
const out = (name) => new URL(`../../assets/sprites/${name}`, import.meta.url);
const save = (name, rows) => writeFileSync(out(name), png(rows[0].length, rows.length, pix(rows)));
save('plunger.png', HEAD);
save('plunger-rod.png', ROD);
save('plunger-coil.png', COIL);
save('plunger-base.png', BASE);

// Preview at 8x: the launcher at rest and squeezed, on dark stone.
const Z = 8;
const scene = (press) => {
  const grid = Array.from({ length: 64 }, () => Array(30).fill('1c1622'));
  const put = (rows, ox, oy) => rows.forEach((r, y) => [...r].forEach((c, x) => {
    const col = KEY[c];
    if (col && grid[oy + y]?.[ox + x] !== undefined) grid[oy + y][ox + x] = col;
  }));
  const headY = 6 + press;
  const baseY = 56;
  for (let y = headY + 10; y < baseY; y++) put([ROD[y % 8]], 13, y);
  const n = 6;
  const span = baseY - (headY + 10);
  for (let i = 0; i < n; i++) put(COIL, 5, Math.round(headY + 10 + (span - 8) * i / (n - 1)));
  put(BASE, 2, baseY);
  put(HEAD, 3, headY);
  return grid;
};
const a = scene(0);
const b = scene(30);
writeFileSync(new URL('./plunger-preview.png', import.meta.url), png(64 * Z, 64 * Z, (x, y) => {
  const gx = Math.floor(x / Z);
  const gy = Math.floor(y / Z);
  const c = gx < 30 ? a[gy][gx] : gx >= 34 ? b[gy][gx - 34] : '1c1622';
  return rgba(c ?? '1c1622');
}));
console.log('wrote plunger.png, plunger-rod.png, plunger-coil.png, plunger-base.png and art/pixel/plunger-preview.png');
