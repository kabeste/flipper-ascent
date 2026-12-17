// The flipper as hot steel just out of the forge: a tapered bar glowing yellow-white at its core,
// through orange to cherry red at the edges, with dark flakes of scale and a cold iron pivot pin.
// 4 frames of a slow heat shimmer. Drawn at 96 x 32 and shown at 1x, pointing right from the pivot.
// node art/pixel/flipper.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const W = 96;
const H = 32;
const FRAMES = 4;
const PIVOT = { x: 14, y: 16 };
const LEN = 71; // pivot to tip centre, as FLIPPER.length
const R0 = 11; // FLIPPER.r0
const R1 = 6; // FLIPPER.r1

const P = {
  outline: '1a0504',
  scale0: '2e0a07',
  scale1: '4e150c',
  red0: '7a160b',
  red1: 'b0250d',
  orange0: 'e04812',
  orange1: 'ff7a22',
  amber: 'ffae3a',
  yellow: 'ffdc7a',
  white: 'fff4cc',
  pin0: '1e1620',
  pin1: '3a2f40',
  pin2: '5c4e66',
};
const rgba = (hex) => (hex ? [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 255] : [0, 0, 0, 0]);
const noise = (x, y, k = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

/** How deep inside the tapered bar a pixel is: 1 on the centre line, 0 at the edge, <0 outside. */
function depth(x, y) {
  const px = x + 0.5;
  const py = y + 0.5;
  const t = Math.min(1, Math.max(0, (px - PIVOT.x) / LEN));
  const cx = PIVOT.x + t * LEN;
  const r = R0 + (R1 - R0) * t;
  const d = Math.hypot(px - cx, py - PIVOT.y);
  return { inside: 1 - d / r, t, dy: (py - PIVOT.y) / r };
}

const HEAT = [P.red0, P.red1, P.orange0, P.orange1, P.amber, P.yellow, P.white];

function frame(f) {
  return (x, y) => {
    const { inside, t, dy } = depth(x, y);
    if (inside < 0) return null;
    // The edge of the bar: a dark outline, one pixel.
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => depth(x + ox, y + oy).inside < 0);
    if (edge) return P.outline;
    // The pivot pin: cold blackened iron with a lit top left, in a ring of the hottest glow.
    const pd = Math.hypot(x + 0.5 - PIVOT.x, y + 0.5 - PIVOT.y);
    if (pd < 3.2) {
      if (pd < 1.3) return x < PIVOT.x && y < PIVOT.y ? P.pin2 : P.pin1;
      return (x + 0.5 - PIVOT.x) + (y + 0.5 - PIVOT.y) < 0 ? P.pin1 : P.pin0;
    }
    if (pd < 4.3) return P.outline;
    // Heat: hottest along the centre line and near the pivot end, cooler at the thin tip; lit a
    // little from above. Blocky hammer marks and a slow shimmer that moves along the bar.
    const hammer = (noise(x >> 1, y >> 1, 3) - 0.5) * 0.22;
    const shimmer = Math.sin(x * 0.35 - f * (Math.PI / 2) + noise(x, 0, 7) * 2) * 0.07;
    let heat = 0.12 + inside * 0.72 - t * 0.12 + hammer * 0.7 + shimmer;
    // Forged faces: a bright bevel along the top edge, a darker one along the bottom.
    if (inside < 0.3) heat += dy < 0 ? 0.16 : -0.14;
    // Scale: dark flakes of oxide crusting the cooler outer skin, fixed in place.
    const flake = noise(x >> 1, y, 11) > 0.9 && inside < 0.45 && inside > 0.12;
    if (flake) return noise(x, y, 13) > 0.5 ? P.scale1 : P.scale0;
    heat = Math.max(0, Math.min(0.999, heat));
    return HEAT[Math.floor(heat * HEAT.length)];
  };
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

const frames = Array.from({ length: FRAMES }, (_, f) => frame(f));
writeFileSync(new URL('../../assets/sprites/flipper.png', import.meta.url),
  png(W * FRAMES, H, (x, y) => rgba(frames[Math.floor(x / W)](x % W, y))));

// Preview: the frames stacked, 6x, on dark stone.
const Z = 6;
const GAP = 4;
writeFileSync(new URL('./flipper-preview.png', import.meta.url), png((W + GAP * 2) * Z, (H * FRAMES + GAP * (FRAMES + 1)) * Z, (px, py) => {
  const x = Math.floor(px / Z) - GAP;
  const yy = Math.floor(py / Z) - GAP;
  const f = Math.floor(yy / (H + GAP));
  const y = yy - f * (H + GAP);
  const c = x >= 0 && x < W && y >= 0 && y < H && f < FRAMES ? frames[f](x, y) : null;
  return rgba(c ?? '1c1622');
}));
console.log('wrote assets/sprites/flipper.png and art/pixel/flipper-preview.png');
