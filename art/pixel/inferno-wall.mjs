// Builds the Inferno's wall sprites (1x, no pixel resized) from two PixelLab images in
// art/pixel/inferno-wall/:
// - wall@inferno.png: a stretch of clustered gothic pillar, lying flat. From shaft.png (an upright
//   column, 32 x 64) it takes the carved ring and the plain shaft below it, mirrors the column's left
//   half onto its right so the strip is symmetric across, and turns it on its side. The shaft rows are
//   all alike, so the strip repeats without a seam.
// - wall-joint@inferno.png: a round carved boss with an ember in it, from boss.png, cut to its edge
//   and mirrored left to right.
// Run: node art/pixel/inferno-wall.mjs
import { readPng, writePng, blank, bbox } from './png.mjs';

const DIR = 'art/pixel/inferno-wall', OUT = 'assets/sprites';
const LIGHT = 1.25; // lift the stone a little so the walls stand out from the floor
const px = (im, x, y) => im.data.subarray((y * im.w + x) * 4, (y * im.w + x) * 4 + 4);
const lift = (p) => { for (let c = 0; c < 3; c++) p[c] = Math.min(255, Math.round(p[c] * LIGHT)); };

// The column: shaft x 7..24 (the ring bulges to 5..26), ring rows 27..38, then the shaft in its
// shadow (39..40) and plain (41..).
const col = readPng(`${DIR}/shaft.png`);
const X0 = 6, THICK = 20; // the strip's thickness: the shaft plus one pixel of ring bulge each side
const ROWS = [...Array(14)].map((_, i) => 27 + i).concat([...Array(18)].map((_, i) => 6 + i));
const wall = blank(ROWS.length, THICK);
ROWS.forEach((sy, sx) => {
  for (let t = 0; t < THICK; t++) {
    const x = X0 + t, from = x < 16 ? x : 31 - x; // mirror the left half
    const p = Buffer.from(px(col, from, sy));
    lift(p);
    p.copy(wall.data, (t * wall.w + sx) * 4);
  }
});
writePng(`${OUT}/wall@inferno.png`, wall);

const boss = readPng(`${DIR}/boss.png`);
const [bx0, by0, bx1, by1] = bbox(boss, 0);
const S = Math.max(bx1 - bx0, by1 - by0) + 1;
const joint = blank(S, S);
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const fx = x < S / 2 ? x : S - 1 - x;
  const p = Buffer.from(px(boss, bx0 + fx, by0 + y));
  lift(p);
  p.copy(joint.data, (y * S + x) * 4);
}
writePng(`${OUT}/wall-joint@inferno.png`, joint);
console.log(`wall ${wall.w}x${wall.h}, joint ${S}x${S}`);
