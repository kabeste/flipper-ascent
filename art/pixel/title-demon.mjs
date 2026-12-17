// Builds the title screen's demon (1x, no pixel resized), two strips cut to one shared box round
// the character so they line up frame for frame:
// - title-demon.png: its idle loop, five frames. A PixelLab still (create_image_pro, 144 x 144) and
//   its PixMiniMax idle animation: art/pixel/title-demon/idle-0..4.png.
// - title-demon-wink.png: seventeen frames from the same still, a PixMiniMax animation pinned to end
//   where it began: the head turns to face the viewer, smirks, winks, and turns back.
//   art/pixel/title-demon/wink-00..16.png.
// Run: node art/pixel/title-demon.mjs
import { readPng, writePng, blank, blit, bbox } from './png.mjs';

const DIR = 'art/pixel/title-demon';
const idle = [0, 1, 2, 3, 4].map((i) => readPng(`${DIR}/idle-${i}.png`));
const wink = [...Array(17)].map((_, i) => readPng(`${DIR}/wink-${String(i).padStart(2, '0')}.png`));
let [x0, y0, x1, y1] = [1e9, 1e9, -1, -1];
for (const f of [...idle, ...wink]) {
  const b = bbox(f, 0);
  x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
}
x0 -= 1; y0 -= 1; // a pixel of air round it
const W = x1 - x0 + 2, H = y1 - y0 + 2;
const strip = (frames, file) => {
  const sheet = blank(W * frames.length, H);
  frames.forEach((f, i) => blit(f, sheet, x0, y0, W, H, i * W, 0));
  writePng(`assets/sprites/${file}`, sheet);
};
strip(idle, 'title-demon.png');
strip(wink, 'title-demon-wink.png');
const b = bbox(idle[0], 0);
console.log(`frame ${W} x ${H}; the still's body spans x ${b[0] - x0}..${b[2] - x0}, y ${b[1] - y0}..${b[3] - y0}`);
