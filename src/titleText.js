// The title's lettering, painted on canvases: FLIPPER as cracked lava, ASCENT as glittering gold.
import Phaser from 'phaser';
import { GOTHIC } from './ui.js';

const PAD = 24; // room round the letters for the glow

/** A small seeded random, so the cracks are the same every visit. */
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A canvas texture the size of `str`, and its 2D context with the font set. */
function canvasFor(scene, key, str, size) {
  const font = `700 ${size}px ${GOTHIC}`;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const w = Math.ceil(probe.measureText(str).width) + PAD * 2;
  const h = Math.ceil(size * 1.25) + PAD * 2;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  return { tex, ctx, w, h, x: w / 2, y: h / 2 + size * 0.04 };
}

/** Jagged crack lines wandering across the whole canvas. */
function crackPaths(w, h, seed) {
  const rnd = random(seed);
  const paths = [];
  for (let i = 0; i < 90; i++) {
    let x = rnd() * w;
    let y = rnd() * h;
    let a = rnd() * Math.PI * 2;
    const pts = [[x, y]];
    const steps = 3 + Math.floor(rnd() * 6);
    for (let s = 0; s < steps; s++) {
      a += (rnd() - 0.5) * 1.6;
      const len = 6 + rnd() * 14;
      x += Math.cos(a) * len;
      y += Math.sin(a) * len;
      pts.push([x, y]);
    }
    paths.push({ pts, width: 1 + rnd() * 2.2 });
  }
  return paths;
}

const stroke = (ctx, { pts }) => {
  ctx.beginPath();
  ctx.moveTo(...pts[0]);
  for (const p of pts.slice(1)) ctx.lineTo(...p);
  ctx.stroke();
};

/**
 * FLIPPER as cracked lava: dark cooled crust with molten light glowing through the cracks, and a
 * second layer of just the cracks, added on top and slowly breathing brighter and dimmer.
 */
export function lavaTitle(scene, x, y, str, size) {
  const base = canvasFor(scene, 'title-lava', str, size);
  const { ctx, w, h } = base;
  const cracks = crackPaths(w, h, 7);
  // The letters, then cooled crust over them, warmer toward the bottom where it's still molten.
  ctx.fillStyle = '#000';
  ctx.fillText(str, base.x, base.y);
  ctx.globalCompositeOperation = 'source-atop';
  const crust = ctx.createLinearGradient(0, PAD, 0, h - PAD);
  crust.addColorStop(0, '#140504');
  crust.addColorStop(0.6, '#240806');
  crust.addColorStop(1, '#3a0e08');
  ctx.fillStyle = crust;
  ctx.fillRect(0, 0, w, h);
  // The cracks: a red-orange glow, then a hot yellow core.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const c of cracks) {
    ctx.strokeStyle = '#5a140a';
    ctx.lineWidth = c.width + 2;
    stroke(ctx, c);
  }
  for (const c of cracks) {
    ctx.strokeStyle = '#a8320f';
    ctx.lineWidth = Math.max(1, c.width - 0.5);
    stroke(ctx, c);
  }
  // Backlight: an amber glow behind the letters, so their dark shapes stand out against it.
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#ffae3a';
  for (const [blur, color] of [[10, '#ffd27a'], [22, '#ffae3a'], [40, '#ff8a1f']]) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.fillText(str, base.x, base.y);
  }
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = 'source-over';
  // A dark rim, so the letters hold their shape against the glow.
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#120403';
  ctx.strokeText(str, base.x, base.y);
  base.tex.refresh();

  // The breathing layer: only the hottest crack cores, clipped to the letters.
  const glow = canvasFor(scene, 'title-lava-glow', str, size);
  const g2 = glow.ctx;
  g2.lineJoin = 'round';
  g2.lineCap = 'round';
  g2.strokeStyle = '#c4501a';
  for (const c of cracks) {
    g2.lineWidth = Math.max(1, c.width - 1);
    stroke(g2, c);
  }
  g2.globalCompositeOperation = 'destination-in';
  g2.fillText(str, glow.x, glow.y);
  g2.globalCompositeOperation = 'source-over';
  glow.tex.refresh();

  scene.add.image(x, y, 'title-lava');
  const hot = scene.add.image(x, y, 'title-lava-glow').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.15);
  scene.tweens.add({ targets: hot, alpha: 0.6, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

/** A four-pointed glint, for the gold's glitter. */
function glintTexture(scene) {
  if (scene.textures.exists('glint')) return;
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff, 1);
  g.fillTriangle(8, 0, 9.2, 8, 6.8, 8).fillTriangle(8, 16, 9.2, 8, 6.8, 8);
  g.fillTriangle(0, 8, 8, 6.8, 8, 9.2).fillTriangle(16, 8, 8, 6.8, 8, 9.2);
  g.fillCircle(8, 8, 1.6);
  g.generateTexture('glint', 16, 16).destroy();
}

/** ASCENT as polished gold, with glints that twinkle at random spots on the letters. */
export function goldTitle(scene, x, y, str, size) {
  const c = canvasFor(scene, 'title-gold', str, size);
  const { ctx, w, h } = c;
  ctx.shadowColor = 'rgba(242, 193, 78, 0.55)';
  ctx.shadowBlur = 16;
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#3a2408';
  ctx.strokeText(str, c.x, c.y);
  ctx.shadowBlur = 0;
  // Gold lit from above, with a hard bevel line across the middle like the brazier's rim.
  const top = c.y - size * 0.45;
  const gold = ctx.createLinearGradient(0, top, 0, top + size * 0.9);
  gold.addColorStop(0, '#fff4c8');
  gold.addColorStop(0.3, '#f2c14e');
  gold.addColorStop(0.52, '#c99a3a');
  gold.addColorStop(0.54, '#7a5218');
  gold.addColorStop(0.7, '#c99a3a');
  gold.addColorStop(1, '#f2c14e');
  ctx.fillStyle = gold;
  ctx.fillText(str, c.x, c.y);
  c.tex.refresh();
  scene.add.image(x, y, 'title-gold');

  // Spots on the letters' faces to glint from.
  const data = ctx.getImageData(0, 0, w, h).data;
  const spots = [];
  for (let py = 0; py < h; py += 3) {
    for (let px = 0; px < w; px += 3) {
      const i = (py * w + px) * 4;
      if (data[i + 3] > 250 && data[i] > 200) spots.push([px - w / 2, py - h / 2]);
    }
  }
  if (!spots.length) return;
  glintTexture(scene);
  const twinkle = (glint) => {
    const [sx, sy] = Phaser.Utils.Array.GetRandom(spots);
    glint.setPosition(x + sx, y + sy).setScale(0).setAngle(Phaser.Math.Between(0, 45));
    scene.tweens.add({
      targets: glint, scale: Phaser.Math.FloatBetween(0.6, 1.2), duration: 260, yoyo: true,
      delay: Phaser.Math.Between(100, 1800), ease: 'Sine.easeInOut', onComplete: () => twinkle(glint),
    });
  };
  for (let i = 0; i < 7; i++) twinkle(scene.add.image(0, 0, 'glint').setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff6d8));
}
