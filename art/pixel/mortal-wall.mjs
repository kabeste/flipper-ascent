// Mortal Realm's walls: a dry-stone garden wall, flat grey slabs laid without mortar, with moss and
// small leaves growing from the gaps and over the edges. A seamless strip the game lays along every
// wall, and a round mossy fieldstone for the joints. Both symmetric, like the Inferno's pillars.
// node art/pixel/mortal-wall.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const P = {
  out: '141a16',
  gap: '20261f',
  st0: '3e4448', st1: '565d60', st2: '737a7b', st3: '959b98', st4: 'b4b8b0',
  m0: '1f3618', m1: '35562a', m2: '4f7a33', m3: '7aa64a',
};
const rgba = (hex) => (hex ? [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 255] : [0, 0, 0, 0]);
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

// ---- The wall strip: 32 long, 20 thick, lying flat ----
const W = 32, H = 20, MID = (H - 1) / 2;
// Thin flat slabs stacked along the wall, as in a dry-stone wall: (length, how far it juts out,
// shade). A 1px dry gap after each. The lengths add to 32 so the strip tiles.
const SLABS = [[4, 0, 1], [3, 1, 0], [4, 0, 2], [2, 1, 1], [3, 1, 0], [3, 0, 2], [3, 1, 1], [2, 0, 0]];
const STARTS = []; { let x = 0; for (const s of SLABS) { STARTS.push(x); x += s[0] + 1; } }
const SPAN = STARTS.at(-1) + SLABS.at(-1)[0] + 1;
if (SPAN !== W) throw new Error(`slabs span ${SPAN}, not ${W}`);
function slabAt(x) { for (let k = 0; k < SLABS.length; k++) if (x >= STARTS[k] && x < STARTS[k] + SLABS[k][0]) return k; return -1; }
// Moss patches: where, how long, how deep, on which edge (1 top, -1 bottom, 0 both).
const MOSS = [[1, 8, 2.2, 1], [8, 6, 1.6, -1], [16, 9, 2.6, 1], [19, 7, 2, -1], [27, 5, 1.4, 1]];
function mossAt(x, side) {
  for (const [a, l, d, s] of MOSS) {
    if (s && s !== side) continue;
    const t = ((x - a + W) % W) / l;
    if (t <= 1) return d * Math.sin(t * Math.PI) + 0.5;
  }
  return 0;
}

function wall(x, y) {
  const side = y < MID ? 1 : -1;
  const e = Math.abs(y - MID); // 0 .. 9.5 from the centre line
  const fromEdge = 9.5 - e;
  const k = slabAt(x);
  const jut = k < 0 ? -1 : SLABS[k][1];
  // Stone reaches 8.5 + jut from the centre; gaps are a little narrower.
  const reach = k < 0 ? 7.5 : 8.5 + jut * 0.6;
  const moss = mossAt(x, side);
  const ragged = moss > 0.5 ? (hash(x, side, 31) - 0.5) * 1.4 : 0;
  if (fromEdge < moss + ragged + (9.5 - reach)) {
    // Moss growing over the stone's edge, or into the gap.
    if (moss <= 0.5) return e <= reach + 0.6 ? P.out : null;
    const depth = moss + (9.5 - reach) - fromEdge;
    if (fromEdge < 0.6) return P.m0;
    const n = hash(x, Math.round(e), 11);
    return depth < 1 ? P.m0 : n > 0.82 ? P.m3 : n > 0.4 ? P.m2 : P.m1;
  }
  if (k < 0) return e < 3 && hash(x, 0, 3) > 0.3 ? P.m1 : P.gap; // a dark gap, sometimes a sprig of moss
  const [len, , shade] = SLABS[k];
  const along = x - STARTS[k];
  // Each slab rounded across the wall and at its ends, with its own shade.
  let level = shade + (e < 3 ? 2 : e < 6.5 ? 1 : 0);
  if ((along === 0 || along === len - 1) && len > 2) level -= 1;
  const n = hash(x, Math.round(e), k);
  if (n > 0.92) level += 1; else if (n < 0.08) level -= 1;
  if (hash(x, Math.round(e), k + 20) > 0.975) return P.m2; // lichen
  return [P.st0, P.st1, P.st2, P.st3, P.st4][Math.max(0, Math.min(4, level))];
}

// ---- The joint: a round fieldstone with a cap of moss, 28 x 28 ----
const J = 28, JC = (J - 1) / 2;
function joint(x, y) {
  const dx = x - JC, dy = y - JC;
  const r = Math.hypot(dx, dy);
  if (r > 13.2) return null;
  if (r > 12.2) return P.out;
  // A cap of moss over the top, drooping a little at the sides.
  const cap = -3 + Math.cos((dx / 13) * Math.PI) * 2.5;
  if (dy < cap) {
    if (r > 11.3) return P.m0;
    return dy < cap - 4 ? (hash(Math.abs(Math.round(dx)), y, 2) > 0.5 ? P.m3 : P.m2) : hash(Math.abs(Math.round(dx)), y, 4) > 0.45 ? P.m2 : P.m1;
  }
  // The stone: lit across its upper face, shadowed below.
  const light = -dy / 13 * 0.6 + (1 - r / 13) * 0.9;
  let level = Math.round(0.6 + light * 2.6);
  const n = hash(Math.abs(Math.round(dx)), y, 7);
  if (n > 0.92) level += 1; else if (n < 0.07) level -= 1;
  if (dy > 9.5 - Math.abs(dx) * 0.1) level = Math.min(level, 0);
  return [P.st0, P.st1, P.st2, P.st3, P.st4][Math.max(0, Math.min(4, level))];
}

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
writeFileSync(new URL('../../assets/sprites/wall@mortal-realm.png', import.meta.url), png(W, H, (x, y) => rgba(wall(x, y))));
writeFileSync(new URL('../../assets/sprites/wall-joint@mortal-realm.png', import.meta.url), png(J, J, (x, y) => rgba(joint(x, y))));

// Preview at 6x: four strips end to end, the same standing upright, and the joint, on Mortal Realm's dark.
const Z = 6, PW = 4 * W + 8 + H + 8 + J, PH = 4 * W;
writeFileSync(new URL('./mortal-wall-preview.png', import.meta.url), png(PW * Z, PH * Z, (px, py) => {
  const x = Math.floor(px / Z), y = Math.floor(py / Z);
  let c = null;
  if (y >= 20 && y < 20 + H && x < 4 * W) c = wall(x % W, y - 20);
  const ux = x - (4 * W + 8);
  if (ux >= 0 && ux < H) c = wall(y % W, ux);
  const jx = x - (4 * W + 8 + H + 8);
  if (jx >= 0 && jx < J && y >= 16 && y < 16 + J) c = joint(jx, y - 16) ?? c;
  return rgba(c ?? '161a20');
}));
console.log('wrote wall@mortal-realm.png, wall-joint@mortal-realm.png and art/pixel/mortal-wall-preview.png');
