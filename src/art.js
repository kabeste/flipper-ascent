// The art list: every sprite the game can use, how big it's drawn and how it animates.
//
// Drop a PNG named after its key into assets/sprites/ (bumper.png, demon-ball.png, ...) and the
// game uses it the next time it loads. Leave it out and the game draws its code placeholder, so
// art can be replaced one piece at a time. A table can have its own version of a sprite:
// bumper@inferno.png is used in the Inferno, bumper.png everywhere else. See ART.md.
import Phaser from 'phaser';

/** How many screen pixels each art pixel covers. Whole numbers keep pixel art crisp. */
export const ART_SCALE = 2;

/** The table keys a sprite can be specialised for: bumper@inferno, table@upper, ... */
export const TABLE_ART = ['inferno', 'lower', 'mortal-realm', 'upper', 'firmament'];

/*
 * Each entry: w x h is one frame in art pixels (drawn at ART_SCALE). frames > 1 means a sprite
 * sheet with the frames side by side, played at fps (loop: false plays once). origin is the
 * point, in art pixels from the frame's top left, that sits on the game's position for it.
 * Default: the middle.
 */
export const ART = {
  // The table
  table: { w: 270, h: 480, origin: [0, 0], note: 'The floor of a whole table, behind everything. Walls are still drawn on top, so leave them out.' },
  bumper: { w: 32, h: 32, frames: 4, fps: 8, note: 'A bumper. The round part should be 25 art px across (50 px in play); glow and flames can spill over.' },
  flipper: { w: 48, h: 16, origin: [7, 8], note: 'The left flipper, lying flat and pointing right, pivot at the origin. The right one is this, mirrored. In play it is 88 x 22 px.' },
  crystal: { w: 12, h: 16, frames: 4, fps: 8, note: 'A soul crystal, bobbing in place. About 9 x 12 art px of crystal.' },

  // The demon
  'demon-ball': { w: 18, h: 18, note: 'Curled into a ball, upright: the game spins it as it rolls. The ball is 13 art px across; horns can stick out. Turns grey (tinted) when its jump is spent.' },
  'demon-leap': { w: 24, h: 32, note: 'Uncurled mid air-jump, leaping to the right (mirrored for left). Origin at the middle of the body.' },
  'demon-walk': { w: 24, h: 32, frames: 4, fps: 10, note: 'Walking to the right along a platform (mirrored for left).' },
  'demon-stand': { w: 24, h: 32, note: 'Standing, facing right. Used for the moment before walking off and for climbing out of the horde.' },
  angel: { w: 40, h: 40, frames: 4, fps: 9, note: 'The redeemed demon, light blue with wings and a halo, flapping. Faces right; floats up off the top of the screen.' },

  // The horde
  horde: { w: 16, h: 56, frames: 4, fps: 6, origin: [8, 4], note: 'One member of the horde: head and horns at the top, body running down out of sight. 25 of them stand side by side, 16 px apart in play, bobbing out of step; the arms that grab you are still drawn in code.' },
};

const sheets = import.meta.glob('../assets/sprites/*.png', { eager: true, query: '?url', import: 'default' });

/** Which art files are present, by key. */
export const present = new Set();

/** Spec for a key, variants (bumper@inferno) included. */
export const spec = (key) => ART[key.split('@')[0]];

/** Queues every sprite that exists. Call from the first scene's preload. */
export function loadArt(scene) {
  for (const [path, url] of Object.entries(sheets)) {
    const key = path.split('/').pop().replace(/\.png$/, '');
    const s = spec(key);
    if (!s) {
      console.warn(`assets/sprites/${key}.png isn't on the art list (src/art.js), so it's ignored.`);
      continue;
    }
    scene.load.spritesheet(key, url, { frameWidth: s.w, frameHeight: s.h });
    present.add(key);
  }
}

/** Once loaded: crisp pixels and an animation for each sheet that has frames. */
export function setUpArt(scene) {
  for (const key of present) {
    const tex = scene.textures.get(key);
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    const s = spec(key);
    const frames = tex.frameTotal - 1; // Phaser counts a whole-image frame too
    if (frames > 1 && !scene.anims.exists(key)) {
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, {}), frameRate: s.fps ?? 8, repeat: s.loop === false ? 0 : -1 });
    }
  }
}

/** The key to use for `base` on a table: its own version if there is one, else the shared one. */
export function artFor(base, tableArt) {
  if (tableArt && present.has(`${base}@${tableArt}`)) return `${base}@${tableArt}`;
  return present.has(base) ? base : null;
}

/** A sprite for `key`, scaled and anchored as the art list says, playing its animation. */
export function addSprite(scene, key, x = 0, y = 0, { startFrame = 0 } = {}) {
  const s = spec(key);
  const [ox, oy] = s.origin ?? [s.w / 2, s.h / 2];
  const sprite = scene.add.sprite(x, y, key, 0).setOrigin(ox / s.w, oy / s.h).setScale(ART_SCALE);
  if (scene.anims.exists(key)) sprite.play({ key, startFrame });
  return sprite;
}

/** Mirrors a sprite left to right about its origin (Phaser's flipX alone mirrors the frame). */
export function faceLeft(sprite, left) {
  const s = spec(sprite.texture.key);
  const [ox] = s.origin ?? [s.w / 2];
  sprite.setFlipX(left).setOrigin((left ? s.w - ox : ox) / s.w, sprite.originY);
  return sprite;
}
