// Builds niche.png, the fountain niche garden-table.mjs lays over the top of table@upper-top, from
// fountain.png (PixelLab, create_image_pro 298 x 400: a Greek woman pouring from a dry terracotta
// jug in a mossy marble arch). PixelLab left the niche's hollow see-through; this fills it with a
// dark recess, lit a little from below, so the statue stands in shadow like the Inferno's saint.
// Everything else outside the stone stays transparent, so the cobbles show round it.
// fountain-alt.png is the other candidate, unused. Run: node art/pixel/garden-table/niche.mjs
import { readPng, writePng, blank, blit } from '../png.mjs';

const W = 540, TOP = 8; // the whole table's width; how far down the table the image starts
const src = readPng(new URL('fountain.png', import.meta.url));
// The hollow: the see-through pixels reachable from inside the arch without leaving its box.
const BOX = [70, 50, 230, 335]; // x0, y0, x1, y1 in fountain.png
const SEEDS = [[100, 150], [195, 150], [100, 300], [195, 300]];
const alpha = (x, y) => src.data[(y * src.w + x) * 4 + 3];
const hollow = new Uint8Array(src.w * src.h);
const stack = SEEDS.filter(([x, y]) => alpha(x, y) < 128);
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < BOX[0] || y < BOX[1] || x > BOX[2] || y > BOX[3] || hollow[y * src.w + x] || alpha(x, y) >= 128) continue;
  hollow[y * src.w + x] = 1;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
let filled = 0;
for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
  const i = (y * src.w + x) * 4;
  if (!hollow[y * src.w + x]) continue;
  // Dark stone at the back of the niche, deepest under the arch, a little warmer near the basin.
  const t = (y - BOX[1]) / (BOX[3] - BOX[1]);
  const a = src.data[i + 3] / 255; // blend under any half-see-through edge pixels
  const back = [30 + 14 * t, 29 + 11 * t, 28 + 7 * t];
  for (let c = 0; c < 3; c++) src.data[i + c] = Math.round(src.data[i + c] * a + back[c] * (1 - a));
  src.data[i + 3] = 255;
  filled++;
}
const out = blank(W, src.h + TOP);
blit(src, out, 0, 0, src.w, src.h, Math.round(W / 2 - src.w / 2), TOP);
writePng(new URL('niche.png', import.meta.url), out);
console.log(`niche.png ${out.w} x ${out.h}; filled ${filled} hollow pixels`);
