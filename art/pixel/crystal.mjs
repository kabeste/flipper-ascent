// The soul crystal: a pale blue diamond, cut into four facets and lit from the top left, with a
// wisp of white mist swirling round inside it. 8 frames, looping. Shown at 1x; the game keeps its
// soft backlit glow and the gentle bob.
// node art/pixel/crystal.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const W = 24;
const H = 32;
const FRAMES = 8;
const CX = 12;
const CY = 16;
const RX = 9.5; // half the width, as the code drawing's r
const RY = 12.5; // half the height

// Darkest to lightest; the mist lifts a pixel up this ramp toward white.
const RAMP = ['3a9ccc', '5cc8ee', '7fe8ff', 'c8f6ff', 'eefcff', 'ffffff'];
const OUTLINE = '123a52';
const rgba = (hex) => (hex ? [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 255] : [0, 0, 0, 0]);

const inside = (x, y) => Math.abs(x + 0.5 - CX) / RX + Math.abs(y + 0.5 - CY) / RY <= 1;

function frame(f) {
  const phase = (f / FRAMES) * Math.PI * 2;
  return (x, y) => {
    if (!inside(x, y)) return null;
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) return OUTLINE;
    const dx = x + 0.5 - CX;
    const dy = y + 0.5 - CY;
    // Facets: the top left catches the light, the bottom right is in shadow.
    let level = dy < 0 ? (dx < 0 ? 2 : 2) : dx < 0 ? 1 : 1;
    // A bright ridge down the middle and across, where the facets meet.
    if (Math.abs(dx) < 0.6 && dy < 0) level += 1;
    // The mist: two arms of a spiral turning slowly round the centre, thinning toward the edges.
    const rho = Math.hypot(dx / RX, dy / RY); // 0 centre, about 1 at the edge
    const theta = Math.atan2(dy / RY, dx / RX);
    const arm = Math.sin(2 * theta - rho * 5 + phase);
    const mist = Math.max(0, arm) ** 1.5 * Math.max(0, 1 - rho * 1.05);
    level += Math.round(mist * 4.2);
    // A glint at the top left, as on the code drawing.
    if (dx < -0.5 && dx > -4 && dy < -3 && dy > -8 && -dy > -dx * 1.3 + 2) level = 5;
    return RAMP[Math.min(RAMP.length - 1, level)];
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
const frames = Array.from({ length: FRAMES }, (_, f) => frame(f));
writeFileSync(new URL('../../assets/sprites/crystal.png', import.meta.url),
  png(W * FRAMES, H, (x, y) => rgba(frames[Math.floor(x / W)](x % W, y))));

// Preview: the 8 frames in a row at 8x, on the Inferno's stone colour.
const Z = 8;
writeFileSync(new URL('./crystal-preview.png', import.meta.url), png((W + 2) * FRAMES * Z, (H + 4) * Z, (px, py) => {
  const gx = Math.floor(px / Z);
  const f = Math.floor(gx / (W + 2));
  const x = gx - f * (W + 2) - 1;
  const y = Math.floor(py / Z) - 2;
  const c = x >= 0 && x < W && y >= 0 && y < H ? frames[f](x, y) : null;
  return rgba(c ?? '1d141c');
}));
console.log('wrote assets/sprites/crystal.png and art/pixel/crystal-preview.png');
