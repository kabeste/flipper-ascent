// Placeholder horde, drawn in code: a seething mass of horns, eyes and, when it has you, arms.
import { COLORS, FIELD } from './constants.js';
import { addSprite, artFor, spec } from './art.js';

const EYE = 0xffc93c;
const COUNT = 25; // fills the bottom of the table, up to a gap beside the launch lane
const RISE = 12; // px the mass climbs at full surge

/** Sprites for the horde, if there's art for it: one per member, animating out of step. */
export function hordeSprites(scene, count = COUNT) {
  const key = artFor('horde');
  if (!key) return null;
  const frames = spec(key).frames ?? 1;
  return Array.from({ length: count }, (_, i) => addSprite(scene, key, 0, 0, { startFrame: (i * 3) % frames }));
}

/**
 * `surge` runs from 0 (calm) to 1 (grabbing). `prey` is what the arms reach for, if anything.
 * `x0` and `spacing` let the title screen draw a wider horde. With `sprites` (from
 * hordeSprites), the members are those sprites and only the arms are drawn here.
 */
export function drawHorde(g, now, { y = FIELD.hordeY, x0 = 28, spacing = 16, count = COUNT, surge = 0, prey = null, sprites = null } = {}) {
  const speed = 3 + surge * 12;
  const heads = [];
  for (let i = 0; i < count; i++) {
    const x = x0 + i * spacing;
    const lift = prey ? RISE * surge * Math.max(0.3, 1 - Math.abs(x - prey.x) / 110) : 0;
    heads.push({ x, y: y + 14 + Math.sin(now * speed + i * 1.9) * 7 - lift });
  }

  g.lineStyle(5, COLORS.horde, 1);
  if (prey && surge > 0) {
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

  if (sprites) {
    // The sprite's origin is the top of the head; the code head's horns start 13 px above hy.
    heads.forEach(({ x, y: hy }, i) => sprites[i]?.setPosition(g.x + x, g.y + hy - 9));
    return;
  }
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
