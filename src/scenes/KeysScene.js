import Phaser from 'phaser';
import { VIEW_W, VIEW_H, COLORS } from '../constants.js';
import { FONT } from '../ui.js';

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
const SOFT = 0xb9a6d6;
const MARKS = {
  KeyZ: { color: COLORS.flipper, draw: (g, x, y) => flipper(g, x, y + 2, 1, 0.6) },
  Slash: { color: COLORS.flipper, draw: (g, x, y) => flipper(g, x, y + 2, -1, 0.6) },
  KeyX: { color: JUMP, draw: (g, x, y) => jump(g, x, y, -1) },
  Period: { color: JUMP, draw: (g, x, y) => jump(g, x, y, 1) },
  Space: { color: COLORS.platform, draw: (g, x, y) => launch(g, x, y) },
  KeyP: { color: SOFT, draw: (g, x, y) => pause(g, x, y) },
  KeyM: { color: SOFT, draw: (g, x, y) => mute(g, x, y) },
};

/** Opened over the Title or Game scene, which waits underneath until it's closed. */
export class KeysScene extends Phaser.Scene {
  constructor() {
    super('Keys');
  }

  create({ from }) {
    const width = 15 * U;
    const x0 = (VIEW_W - width) / 2;
    const y0 = VIEW_H / 2 - 80;
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, COLORS.bg, 0.88).setInteractive();
    const g = this.add.graphics();
    g.fillStyle(0x07040d, 1).fillRoundedRect(x0 - 10, y0 - 10, width + 20 - GAP, 5 * U + 20 - GAP, 10);
    g.lineStyle(2, COLORS.hudLine, 1).strokeRoundedRect(x0 - 10, y0 - 10, width + 20 - GAP, 5 * U + 20 - GAP, 10);

    const labels = new Map();
    ROWS.forEach((row, r) => {
      let x = x0;
      for (const [code, label, size = 1] of row) {
        const w = size * U - GAP;
        const h = U - GAP;
        const y = y0 + r * U;
        const mark = MARKS[code];
        g.fillStyle(mark ? mark.color : 0x1a1226, mark ? 0.18 : 1).fillRoundedRect(x, y, w, h, 4);
        g.lineStyle(mark ? 2 : 1, mark ? mark.color : 0x3a2a55, 1).strokeRoundedRect(x, y, w, h, 4);
        if (mark) mark.draw(g, x + w / 2, y + h / 2);
        // Marked keys keep a small label in the corner; the rest are dim and centred.
        const t = this.add.text(mark ? x + 4 : x + w / 2, mark ? y + 2 : y + h / 2, label,
          { fontFamily: FONT, fontSize: mark ? '9px' : '12px', color: mark ? '#e9dcff' : '#5a4a78' })
          .setOrigin(mark ? 0 : 0.5, mark ? 0 : 0.5);
        labels.set(code, t);
        x += size * U;
      }
    });
    navigator.keyboard?.getLayoutMap?.()
      .then((map) => map.forEach((key, code) => labels.get(code)?.setText(key.toUpperCase())))
      .catch(() => {}); // not allowed here: keep the US labels

    this.add.text(VIEW_W / 2, y0 + 5 * U + 40, 'click or press any key to close',
      { fontFamily: FONT, fontSize: '14px', color: '#8a78a8' }).setOrigin(0.5);

    const close = () => {
      this.scene.resume(from);
      this.scene.stop();
    };
    this.input.once('pointerdown', close);
    this.input.keyboard.once('keydown', close);
  }
}

function flipper(g, x, y, dir, size = 1) {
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
function jump(g, x, y, dir) {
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
function launch(g, x, y) {
  g.fillStyle(COLORS.platform, 1);
  g.fillRect(x - 12, y + 7, 24, 4);
  g.fillRect(x - 2, y - 4, 4, 11);
  g.fillTriangle(x, y - 12, x - 7, y - 3, x + 7, y - 3);
}

function pause(g, x, y) {
  g.fillStyle(SOFT, 1).fillRect(x - 5, y - 6, 3, 13).fillRect(x + 2, y - 6, 3, 13);
}

function mute(g, x, y) {
  g.fillStyle(SOFT, 1).fillRect(x - 7, y - 3, 4, 7).fillTriangle(x - 4, y, x + 2, y - 7, x + 2, y + 7);
  g.lineStyle(1.5, SOFT, 1).lineBetween(x + 4, y - 4, x + 9, y + 4).lineBetween(x + 9, y - 4, x + 4, y + 4);
}
