// The exits' gold, in the brazier's palette: a platform plate that tiles along any length, and a
// pointed doorway arch over the way through to the shaft. Placed pixel by pixel, shown at 1x.
// node art/pixel/exit.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const P = {
  outline: '0b070d',
  gold0: '6e4a16',
  gold1: 'c99a3a',
  gold2: 'f2c14e',
  gold3: 'fff0b0',
  dark: '0a0612',
  dark1: '1a1020',
};
const rgba = (hex) => (hex ? [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 255] : [0, 0, 0, 0]);

// ---- The platform: 32 x 12, repeating left to right ------------------------------------------
// Rows 1-7 are the plate (the 8 px the ball stands on, centred on row 4); a row of teeth hangs
// under it like the brazier's rim.
const PW = 32;
const PH = 12;
function platform(x, y) {
  const rivet = x % 16 === 7 || x % 16 === 8;
  if (y === 0) return P.outline;
  if (y === 1) return P.gold3;
  if (y === 2) return P.gold2;
  if (y >= 3 && y <= 5) {
    if (rivet && y === 4) return x % 16 === 7 ? P.gold3 : P.gold0;
    if (rivet && y === 3) return x % 16 === 7 ? P.gold2 : P.gold1;
    if (rivet && y === 5) return P.gold0;
    if (x % 16 === 15 && y !== 4) return P.gold0; // a seam between plates
    return P.gold1;
  }
  if (y === 6) return P.gold0;
  if (y === 7) return P.outline;
  // Teeth: 4 wide every 8, the first at x 2.
  const t = (x + 6) % 8;
  if (y <= 9 && t < 4) return t === 0 ? P.gold1 : t === 3 ? P.outline : P.gold0;
  if (y === 10 && t < 4) return P.outline;
  return null;
}

// ---- The doorway: a pointed arch, 20 x 72 ------------------------------------------------------
const DW = 20;
const DH = 72;
const SPRING = 18; // where the sides start to curve in
const inArch = (x, y, l, r) => {
  // Centres of a pixel, inside a pointed arch spanning l..r.
  const px = x + 0.5;
  const py = y + 0.5;
  if (px < l || px > r) return false;
  if (py >= SPRING) return true;
  const w = r - l;
  return Math.hypot(px - r, py - SPRING) <= w && Math.hypot(px - l, py - SPRING) <= w;
};
const outer = (x, y) => y < DH && inArch(x, y, 0, DW);
const inner = (x, y) => y < DH && inArch(x, y, 5, DW - 5) && y >= 4;
function doorway(x, y) {
  if (!outer(x, y)) return null;
  if (inner(x, y)) {
    // The way through: dark, a little lighter low down where the platform's light reaches.
    return y > DH - 10 ? P.dark1 : P.dark;
  }
  const edge = !outer(x - 1, y) || !outer(x + 1, y) || !outer(x, y - 1);
  if (edge) return P.outline;
  const rim = inner(x - 1, y) || inner(x + 1, y) || inner(x, y + 1) || inner(x - 1, y + 1) || inner(x + 1, y + 1);
  if (rim) return P.gold0; // shadow where the frame meets the opening
  const left = x < DW / 2;
  // Lit from the top left, like the brazier: bright on the outer left edge and the arch's top.
  const outerEdge = !outer(x - 1, y) || !outer(x + 1, y) || !outer(x, y - 1) || !outer(x - 2, y) || !outer(x + 2, y) || !outer(x, y - 2);
  // Rivets: the keystone, and one on each jamb halfway down.
  const cx = DW / 2;
  if ((y === 5 || y === 6) && (x === cx - 1 || x === cx)) return y === 5 && x === cx - 1 ? P.gold3 : P.gold0;
  if ((y === 40 || y === 41) && (x === 2 || x === 3 || x === DW - 4 || x === DW - 3)) {
    const lx = x < cx ? x - 2 : x - (DW - 4);
    return y === 40 && lx === 0 ? P.gold3 : y === 41 && lx === 1 ? P.gold0 : P.gold1;
  }
  if (outerEdge) return left || y < SPRING - 4 ? P.gold2 : P.gold1;
  // Base blocks: a darker band where the jambs stand on the platform.
  if (y >= DH - 4) return y === DH - 4 ? P.gold2 : P.gold0;
  return left ? P.gold1 : P.gold0;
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
const out = (name) => new URL(`../../assets/sprites/${name}`, import.meta.url);
writeFileSync(out('platform.png'), png(PW, PH, (x, y) => rgba(platform(x, y))));
writeFileSync(out('doorway.png'), sheet((x, y, f) => !frontJamb(x, y, f)));
writeFileSync(out('doorway-front.png'), sheet(frontJamb));

// A preview at 6x: the platform tiled 4 times with the doorway standing on it.
const Z = 6;
const VW = PW * 4 + 8;
const VH = DH + PH + 8;
const at = (x, y) => {
  const dx = x - (VW - DW - 4);
  const dy = y - 4;
  if (dx >= 0 && dx < DW && dy >= 0 && dy < DH && doorway(dx, dy)) return doorway(dx, dy);
  const py = y - (4 + DH - 1);
  if (py >= 0 && py < PH && x >= 4 && x < VW - 4 && platform((x - 4) % PW, py)) return platform((x - 4) % PW, py);
  return '2a2230';
};
writeFileSync(new URL('./exit-preview.png', import.meta.url), png(VW * Z, VH * Z, (x, y) => rgba(at(Math.floor(x / Z), Math.floor(y / Z)))));
console.log('wrote platform.png, doorway.png, doorway-front.png and art/pixel/exit-preview.png');
