// Mortal Realm's swinging exit door, lying flat with its hinge on the left: an oak plank with
// running grain and a knot or two, bound by two black iron straps with rivets, swinging on an iron
// hinge knuckle. The game turns it about the hinge.
// node art/pixel/door.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const W = 84, H = 16;
const HX = 8, HY = 7.5; // the hinge pin: the sprite's origin, where the door turns
const END = 81; // the plank's far end
const T0 = 3, T1 = 12; // the plank's top and bottom rows
const P = {
  out: '1a0f08',
  w0: '3e2413', w1: '5a361c', w2: '7a4a26', w3: '9a6234', w4: 'c08850',
  i0: '1e1620', i1: '3a2f40', i2: '6a5c78', i3: 'b8acc8',
};
const rgba = (hex) => (hex ? [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 255] : [0, 0, 0, 0]);
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const STRAPS = [[14, 19], [60, 65]]; // iron straps across the plank (x from, to)
const KNOTS = [[38, 6, 2.2], [72, 9, 1.6]]; // x, y, radius

function door(x, y) {
  // The hinge knuckle: an iron ring with the pin in it.
  const r = Math.hypot(x + 0.5 - HX, y + 0.5 - HY);
  if (r < 5.4) {
    if (r > 4.5) return P.i0;
    if (r < 1.2) return P.i0; // the pin
    return y + 0.5 < HY - 1 ? P.i3 : y + 0.5 < HY + 1.5 ? P.i2 : P.i1;
  }
  if (x < HX || x > END || y < T0 - 1 || y > T1 + 1) return null;
  // Rounded far end.
  if (x === END && (y <= T0 || y >= T1)) return null;
  if (y === T0 - 1 || y === T1 + 1 || x === END) return P.out;
  // Iron straps, wrapping over the plank's edges, with rivets.
  for (const [a, b] of STRAPS) {
    if (x >= a && x <= b) {
      if (x === a || x === b) return P.i0;
      if ((y === T0 + 2 || y === T1 - 2) && x === (a + b) >> 1) return P.i3; // rivet heads
      return y <= T0 + 1 ? P.i2 : y >= T1 - 1 ? P.i0 : P.i1;
    }
  }
  // Knots, with the grain bending round them.
  for (const [kx, ky, kr] of KNOTS) {
    const d = Math.hypot(x - kx, (y - ky) * 1.4);
    if (d < kr) return d < kr * 0.5 ? P.w0 : P.w1;
  }
  // Shading across the plank: lit along its top edge, darker below.
  let level = y === T0 ? 4 : y <= T0 + 2 ? 3 : y >= T1 ? 1 : 2;
  // Grain: long streaks that wave a little, and bend near the knots.
  let bend = 0;
  for (const [kx, ky, kr] of KNOTS) bend += (kr * 2.2) / (1 + Math.abs(x - kx)) * Math.sign(y - ky || 1) * 0.6;
  const streak = Math.sin((y + bend) * 2.1 + Math.sin(x * 0.17) * 0.9);
  if (streak > 0.82) level -= 1;
  if (hash(x, y, 5) > 0.93) level -= 1;
  else if (hash(x, y, 6) > 0.95) level += 1;
  return [P.w0, P.w1, P.w2, P.w3, P.w4][Math.max(0, Math.min(4, level))];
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
writeFileSync(new URL('../../assets/sprites/door.png', import.meta.url), png(W, H, (x, y) => rgba(door(x, y))));
const Z = 8;
writeFileSync(new URL('./door-preview.png', import.meta.url), png((W + 4) * Z, (H + 4) * Z, (px, py) => {
  const x = Math.floor(px / Z) - 2, y = Math.floor(py / Z) - 2;
  const c = x >= 0 && x < W && y >= 0 && y < H ? door(x, y) : null;
  return rgba(c ?? '161a20');
}));
console.log('wrote assets/sprites/door.png and art/pixel/door-preview.png');
