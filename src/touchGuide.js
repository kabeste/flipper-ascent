// The touch controls, for the title screen in place of the keyboard: a small picture of the
// screen with each control where it really is, and a key beside it.
import { COLORS } from './constants.js';
import { FONT, PURPLE, STONE_HEX } from './ui.js';
import { flipper, hourglass, jump, pause } from './scenes/KeysScene.js';

const JUMP = 0xff6b81;
const HEIGHT = 170;

/** Draws the guide with its top at y0, and returns what it made so it can be shown and hidden. */
export function drawTouchGuide(scene, y0) {
  const made = [];
  const g = scene.add.graphics();
  made.push(g);

  // The screen: top bar, two halves, the launch lane down the right.
  const [x0, w, h] = [40, 150, HEIGHT];
  const lane = x0 + w - 16;
  const mid = x0 + (lane - x0) / 2;
  const bar = y0 + 18;
  g.fillStyle(0x07040d, 1).fillRoundedRect(x0, y0, w, h, 10);
  g.fillStyle(COLORS.flipper, 0.07).fillRect(x0 + 2, bar, mid - x0 - 3, h - 20).fillRect(mid + 1, bar, lane - mid - 1, h - 20);
  g.lineStyle(2, STONE_HEX, 1).strokeRoundedRect(x0, y0, w, h, 10);
  g.lineStyle(1, STONE_HEX, 1).lineBetween(x0, bar, x0 + w, bar).lineBetween(lane, bar, lane, y0 + h);
  for (let y = bar + 4; y < y0 + h - 4; y += 10) g.lineBetween(mid, y, mid, y + 5); // dashed: the halves
  pause(g, mid - 8, y0 + 9);
  speaker(g, mid + 10, y0 + 9);
  chevrons(g, lane + 8, y0 + h - 70, 0.8);
  g.fillStyle(COLORS.platform, 1).fillRect(lane + 4, y0 + h - 14, 8, 4); // the plunger
  flipper(g, x0 + 52, y0 + h - 30, 1, 0.75);
  flipper(g, lane - 52, y0 + h - 30, -1, 0.75);
  jumpButton(g, x0 + 17, y0 + h - 17, -1);
  jumpButton(g, lane - 17, y0 + h - 17, 1);
  hourglass(g, mid, y0 + h - 12);

  // The key: what each one does.
  const rows = [
    [(x, y) => flipper(g, x, y + 2, 1, 0.6), 'Hold either half: flipper'],
    [(x, y) => jumpButton(g, x, y, 1), 'Tap a circle: jump'],
    [(x, y) => chevrons(g, x, y - 4, 1), 'Pull down the lane: launch'],
    [(x, y) => hourglass(g, x, y), 'Hourglass, when worn: slow time'],
    [(x, y) => { pause(g, x - 9, y); speaker(g, x + 9, y); }, 'Pause and sound'],
  ];
  rows.forEach(([icon, words], i) => {
    const y = y0 + 14 + i * 35;
    icon(222, y);
    made.push(scene.add.text(250, y, words, { fontFamily: FONT, fontSize: '17px', color: PURPLE }).setOrigin(0, 0.5));
  });
  return made;
}

function jumpButton(g, x, y, dir) {
  g.fillStyle(JUMP, 0.16).fillCircle(x, y, 13);
  g.lineStyle(1.5, JUMP, 0.8).strokeCircle(x, y, 13);
  jump(g, x, y, dir);
}

function chevrons(g, x, y, scale) {
  g.lineStyle(2.5, COLORS.platform, 1);
  for (let i = 0; i < 3; i++) {
    const cy = y + i * 9 * scale;
    g.strokePoints([{ x: x - 6 * scale, y: cy }, { x, y: cy + 6 * scale }, { x: x + 6 * scale, y: cy }]);
  }
}

function speaker(g, x, y) {
  const c = COLORS.titlePurple;
  g.fillStyle(c, 1).fillRect(x - 7, y - 3, 4, 7).fillTriangle(x - 4, y, x + 2, y - 7, x + 2, y + 7);
  g.lineStyle(1.5, c, 1);
  g.beginPath().arc(x + 3, y, 4, -0.9, 0.9).strokePath();
  g.beginPath().arc(x + 3, y, 8, -0.9, 0.9).strokePath();
}
