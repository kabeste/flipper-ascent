// The horde: a roiling pile of curled-up demons, the ones who never made it out, and, when it has
// you, their arms. Drawn in code when there's no sprite for it.
import { COLORS, FIELD } from './constants.js';
import { addSprite, artFor, spec } from './art.js';
import { CHARACTERS } from './characterList.js';

const EYE = 0xffc93c;
const COUNT = 25; // fills the bottom of the table, up to a gap beside the launch lane
const RISE = 12; // px the mass climbs at full surge

// The pile: rows of heads, deepest first, each a little darker so the player's own ball stands out.
const STEP = 20; // px between heads in a row
const ROW = 12; // px between rows
const SHADES = [0xb08a96, 0x7a5c6a, 0x56404e, 0x3c2c38]; // surface row first

/**
 * The pile, if there's art for it: a `horde` sprite, or else the demon's own curled-up ball.
 * Heads fill `width` px from `x0`, `rows` deep, each with its own churn.
 */
export function hordeSprites(scene, { x0 = FIELD.left, width = FIELD.laneWall - FIELD.left, rows = 3 } = {}) {
  // Every climber who never made it out is in the pile: a mix of all the characters' heads,
  // or a `horde` sprite if there is one.
  const own = artFor('horde');
  const keys = own ? [own] : CHARACTERS.map((c) => artFor(c.keys.ball)).filter(Boolean);
  if (!keys.length) return null;
  const members = [];
  const rand = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  for (let row = rows - 1; row >= 0; row--) {
    for (let bx = STEP / 2 + (row % 2 ? STEP / 2 : 0); bx <= width - STEP / 2 + 1; bx += STEP) {
      const n = members.length + 1;
      const key = keys[Math.floor(rand(n + 0.75) * keys.length)];
      const sprite = addSprite(scene, key, 0, 0, { startFrame: n % (spec(key).frames ?? 1) }).setTint(SHADES[Math.min(row, SHADES.length - 1)]);
      members.push({ sprite, x: x0 + bx, row, phase: rand(n) * 6.28, rate: 0.7 + rand(n + 0.5) * 0.6, turn: rand(n + 0.25) < 0.5 ? -1 : 1 });
    }
  }
  return members;
}

/**
 * `surge` runs from 0 (calm) to 1 (grabbing). `prey` is what the arms reach for, if anything.
 * `x0` and `spacing` let the title screen draw a wider horde. With `sprites` (from
 * hordeSprites), the horde is that pile of heads, laid out when it was made.
 */
export function drawHorde(g, now, { y = FIELD.hordeY, x0 = 28, spacing = 16, count = COUNT, surge = 0, prey = null, sprites = null } = {}) {
  const speed = 3 + surge * 12;
  const heads = [];
  for (let i = 0; i < count; i++) {
    const x = x0 + i * spacing;
    const lift = prey ? RISE * surge * Math.max(0.3, 1 - Math.abs(x - prey.x) / 110) : 0;
    heads.push({ x, y: y + 14 + Math.sin(now * speed + i * 1.9) * 7 - lift });
  }

  if (sprites) {
    drawPile(g, now, y, speed, surge, prey, sprites);
    return;
  }
  drawArms(g, heads, surge, prey);
  g.fillStyle(COLORS.horde, 1);
  for (const { x, y: hy } of heads) {
    g.fillTriangle(x - 8, hy + 2, x - 2, hy, x - 8, hy - 13);
    g.fillTriangle(x + 8, hy + 2, x + 2, hy, x + 8, hy - 13);
    g.fillCircle(x, hy + 8, 11);
    g.fillRect(x - spacing / 2 - 2, hy + 10, spacing + 4, 90);
  }
  g.fillStyle(EYE, 1);
  heads.forEach(({ x, y: hy }, i) => {
    if (i % 2) return;
    g.fillCircle(x - 3, hy + 7, 1.6 + surge).fillCircle(x + 3, hy + 7, 1.6 + surge);
  });
}

/** Arms reach up out of the heads nearest the prey and close on it. */
function drawArms(g, heads, surge, prey) {
  if (!prey || surge <= 0) return;
  g.lineStyle(5, COLORS.horde, 1);
  for (const h of heads) {
    const reach = Math.abs(h.x - prey.x);
    if (reach > 50) continue;
    const t = Math.min(1, surge * 1.2);
    const hx = h.x + (prey.x - h.x) * t * 0.8;
    const hy = h.y + (prey.y + 12 - h.y) * t;
    const elbow = { x: h.x + (h.x - prey.x) * 0.25, y: (h.y + hy) / 2 };
    g.lineBetween(h.x, h.y, elbow.x, elbow.y).lineBetween(elbow.x, elbow.y, hx, hy);
    g.fillStyle(COLORS.horde, 1).fillCircle(hx, hy, 5);
  }
}

/** The pile: every head bobs, sways and turns on its own clock, faster as the horde gets worked up. */
function drawPile(g, now, y, speed, surge, prey, members) {
  const surface = [];
  let left = Infinity;
  let right = -Infinity;
  for (const m of members) {
    const t = now * speed * m.rate + m.phase;
    const x = m.x + Math.sin(t * 0.6) * 4;
    let hy = y + 8 + m.row * ROW + Math.sin(t) * (4 + 2 * surge);
    if (prey && m.row === 0) hy -= RISE * surge * Math.max(0.3, 1 - Math.abs(x - prey.x) / 110);
    m.sprite.setPosition(g.x + x, g.y + hy).setRotation(Math.sin(t * 0.45) * 0.6 * m.turn);
    if (m.row === 0) surface.push({ x, y: hy });
    left = Math.min(left, m.x);
    right = Math.max(right, m.x);
  }
  // Darkness under the pile, so nothing shows through between the heads.
  g.fillStyle(0x12060c, 1).fillRect(left - 10, y + 14, right - left + 20, 110);
  drawArms(g, surface, surge, prey);
}
