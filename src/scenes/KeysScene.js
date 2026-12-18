import Phaser from 'phaser';
import { VIEW_W, VIEW_H, COLORS } from '../constants.js';
import { FONT, STONE, STONE_HEX } from '../ui.js';

// A full keyboard, with the game's keys marked by what they do. The marks go by position,
// so they're right on any layout; the letters come from the player's own layout when the
// browser will say (Chrome and Edge, outside cross-origin frames), otherwise US.
const U = 33; // one key width
const GAP = 3;
const ROWS = [
  [['Backquote', '`'], ...'1234567890'.split('').map((c) => [`Digit${c}`, c]), ['Minus', '-'], ['Equal', '='], ['Backspace', '⌫', 2]],
  [['Tab', 'tab', 1.5], ...'QWERTYUIOP'.split('').map((c) => [`Key${c}`, c]), ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\', 1.5]],
  [['CapsLock', 'caps', 1.75], ...'ASDFGHJKL'.split('').map((c) => [`Key${c}`, c]), ['Semicolon', ';'], ['Quote', "'"], ['Enter', 'enter', 2.25]],
  [['ShiftLeft', 'shift', 2.25], ...'ZXCVBNM'.split('').map((c) => [`Key${c}`, c]), ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ShiftRight', 'shift', 2.75]],
  [['ControlLeft', 'ctrl', 1.25], ['MetaLeft', '', 1.25], ['AltLeft', 'alt', 1.25], ['Space', '', 6.25],
    ['AltRight', 'alt', 1.25], ['MetaRight', '', 1.25], ['ContextMenu', '', 1.25], ['ControlRight', 'ctrl', 1.25]],
];
const JUMP = 0xff6b81;
const SOFT = COLORS.titlePurple; // pause and mute, in the title screen's purple
const MARKS = {
  KeyZ: { color: COLORS.flipper, draw: (g, x, y) => flipper(g, x, y + 2, 1, 0.6) },
  Slash: { color: COLORS.flipper, draw: (g, x, y) => flipper(g, x, y + 2, -1, 0.6) },
  KeyX: { color: JUMP, draw: (g, x, y) => jump(g, x, y, -1) },
  Period: { color: JUMP, draw: (g, x, y) => jump(g, x, y, 1) },
  Space: { color: COLORS.platform, draw: (g, x, y) => launch(g, x, y) },
  KeyP: { color: SOFT, draw: (g, x, y) => pause(g, x, y) },
  KeyM: { color: SOFT, draw: (g, x, y) => mute(g, x, y) },
  Enter: { color: 0x7fe8ff, draw: (g, x, y) => hourglass(g, x, y) }, // slow time, with an hourglass item worn
};

export const KEYBOARD_H = 5 * U - GAP;

/** Draws the keyboard, centred across the screen with its top row at y0. */
export function drawKeyboard(scene, y0) {
  const width = 15 * U;
  const x0 = (VIEW_W - width) / 2;
  const g = scene.add.graphics();
  g.fillStyle(0x07040d, 1).fillRoundedRect(x0 - 10, y0 - 10, width + 20 - GAP, KEYBOARD_H + 20, 10);
  g.lineStyle(2, STONE_HEX, 1).strokeRoundedRect(x0 - 10, y0 - 10, width + 20 - GAP, KEYBOARD_H + 20, 10);

  const labels = new Map();
  ROWS.forEach((row, r) => {
    let x = x0;
    for (const [code, label, size = 1] of row) {
      const w = size * U - GAP;
      const h = U - GAP;
      const y = y0 + r * U;
      const mark = MARKS[code];
      g.fillStyle(mark ? mark.color : 0x1a1226, mark ? 0.18 : 1).fillRoundedRect(x, y, w, h, 4);
      g.lineStyle(mark ? 2 : 1, mark ? mark.color : STONE_HEX, 1).strokeRoundedRect(x, y, w, h, 4);
      if (mark) mark.draw(g, x + w / 2, y + h / 2);
      // Marked keys keep a small label in the corner; the rest are dim and centred.
      const t = scene.add.text(mark ? x + 4 : x + w / 2, mark ? y + 2 : y + h / 2, label,
        { fontFamily: FONT, fontSize: mark ? '9px' : '12px', color: STONE })
        .setOrigin(mark ? 0 : 0.5, mark ? 0 : 0.5);
      labels.set(code, t);
      x += size * U;
    }
  });
  navigator.keyboard?.getLayoutMap?.()
    .then((map) => map.forEach((key, code) => labels.get(code)?.setText(key.toUpperCase())))
    .catch(() => {}); // not allowed here: keep the US labels
}

/** Opened over the Game scene from the HUD icon, which waits underneath until it's closed. */
export class KeysScene extends Phaser.Scene {
  constructor() {
    super('Keys');
  }

  create({ from }) {
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, COLORS.bg, 0.88).setInteractive();
    const y0 = VIEW_H / 2 - 80;
    drawKeyboard(this, y0);

    this.add.text(VIEW_W / 2, y0 + 5 * U + 40, 'click or press any key to close',
      { fontFamily: FONT, fontSize: '14px', color: STONE }).setOrigin(0.5);

    const close = () => {
      this.scene.resume(from);
      this.scene.stop();
    };
    this.input.once('pointerdown', close);
    this.input.keyboard.once('keydown', close);
  }
}

export function flipper(g, x, y, dir, size = 1) {
  const [px, py] = [x - dir * 16 * size, y - 3];
  const [tx, ty] = [x + dir * 14 * size, y + 6 * size];
  const len = Math.hypot(tx - px, ty - py);
  const [nx, ny] = [-(ty - py) / len, (tx - px) / len];
  g.fillStyle(COLORS.flipper, 1);
  const [r0, r1] = [6 * size, 3 * size];
  g.fillPoints([
    { x: px + nx * r0, y: py + ny * r0 }, { x: tx + nx * r1, y: ty + ny * r1 },
    { x: tx - nx * r1, y: ty - ny * r1 }, { x: px - nx * r0, y: py - ny * r0 },
  ], true);
  g.fillCircle(px, py, r0).fillCircle(tx, ty, r1);
}

/** A curved arrow leaping up and to one side. */
export function jump(g, x, y, dir) {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push({ x: x - dir * 7 + dir * 13 * t, y: y + 9 - 16 * Math.sin((t * Math.PI) / 2) });
  }
  g.lineStyle(3, JUMP, 1).strokePoints(pts);
  const end = pts[pts.length - 1];
  g.fillStyle(JUMP, 1).fillTriangle(end.x + dir * 6, end.y, end.x - dir * 2, end.y - 6, end.x - dir * 2, end.y + 6);
}

/** An arrow up off a plunger. */
export function launch(g, x, y) {
  g.fillStyle(COLORS.platform, 1);
  g.fillRect(x - 12, y + 7, 24, 4);
  g.fillRect(x - 2, y - 4, 4, 11);
  g.fillTriangle(x, y - 12, x - 7, y - 3, x + 7, y - 3);
}

export function hourglass(g, x, y) {
  g.fillStyle(0x7fe8ff, 1);
  g.fillTriangle(x - 6, y - 8, x + 6, y - 8, x, y);
  g.fillTriangle(x - 6, y + 8, x + 6, y + 8, x, y);
}

export function pause(g, x, y) {
  g.fillStyle(SOFT, 1).fillRect(x - 5, y - 6, 3, 13).fillRect(x + 2, y - 6, 3, 13);
}

export function mute(g, x, y) {
  g.fillStyle(SOFT, 1).fillRect(x - 7, y - 3, 4, 7).fillTriangle(x - 4, y, x + 2, y - 7, x + 2, y + 7);
  g.lineStyle(1.5, SOFT, 1).lineBetween(x + 4, y - 4, x + 9, y + 4).lineBetween(x + 9, y - 4, x + 4, y + 4);
}
