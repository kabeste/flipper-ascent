// The art list: every sprite the game can use, how big it's drawn and how it animates.
//
// Drop a PNG named after its key into assets/sprites/ (bumper.png, demon-ball.png, ...) and the
// game uses it the next time it loads. Leave it out and the game draws its code placeholder, so
// art can be replaced one piece at a time. A table can have its own version of a sprite:
// bumper@inferno.png is used in the Inferno, bumper.png everywhere else. See ART.md.
import Phaser from 'phaser';
import { CHARACTERS } from './characterList.js';

/**
 * How many screen pixels each art pixel covers. Everything is drawn at 1, so all the art shares
 * one pixel size. Keep it a whole number: anything else blurs pixel art.
 */
export const ART_SCALE = 1;

/** The table keys a sprite can be specialised for: bumper@inferno, table@upper, ... */
export const TABLE_ART = ['inferno', 'lower', 'lower-top', 'mortal-realm', 'upper', 'upper-top', 'firmament'];

/*
 * Each entry: w x h is one frame in art pixels (drawn at ART_SCALE). frames > 1 means a sprite
 * sheet with the frames side by side, played at fps (loop: false plays once). origin is the
 * point, in art pixels from the frame's top left, that sits on the game's position for it.
 * Default: the middle. An entry's `scale` overrides ART_SCALE for that sprite, but mixed
 * pixel sizes look patchy, so use it only as a stopgap.
 */
export const ART = {
  // The table
  table: { w: 500, h: 940, origin: [0, 0], note: 'The floor of a table, behind everything: the playfield from the walls\' top left (20, 20) down to the foot. Leave the rounded top-left corner clear; the game mirrors it for tables whose rounded corner is on the right. Walls are drawn on top.' },
  wall: { w: 32, h: 20, note: 'A stretch of wall, lying flat: its length runs left to right and repeats seamlessly. The game tiles it along every wall, turned to the wall\'s angle and centred on it, so on the upright side walls it stands as a pillar shaft and on the curved top corner it bends into an arch rib. Keep it symmetric top to bottom, since walls can run either way.' },
  plunger: { w: 24, h: 10, origin: [12, 0], note: 'The launcher\'s head: a gold cup the ball sits in, with a neck onto the rod. Its top edge is where the ball rests.' },
  'plunger-rod': { w: 4, h: 8, note: 'The launcher\'s gold rod, upright: repeats seamlessly top to bottom, tiled from the head down to the mount.' },
  'plunger-coil': { w: 20, h: 8, note: 'One coil of the launcher\'s spring, tilted like a helix. Six are stacked down the rod; the game squeezes the spring by spacing them closer.' },
  'plunger-base': { w: 26, h: 6, note: 'The gold mount the launcher\'s spring stands on.' },
  platform: { w: 32, h: 12, origin: [0, 4], note: 'The gold exit platform, lying flat: repeats seamlessly left to right and is tiled along the whole platform. The plate the demon stands on is rows 1-7, centred on row 4 (the platform line); anything below can hang down.' },
  doorway: { w: 20, h: 72, frames: 2, still: true, origin: [10, 72], note: 'The back of the doorway over the way through to the shaft, drawn behind the demon: the arch, the dark opening and the jamb the demon passes first. Its bottom middle sits on the exit platform at the shaft end. Frame 0 for an exit on the right, frame 1 for one on the left.' },
  'doorway-front': { w: 20, h: 72, frames: 2, still: true, origin: [10, 72], note: 'The front of the doorway, drawn over the demon: the jamb it passes second, so it walks through. Same canvas as the doorway; frame 0 is the right jamb, frame 1 the left.' },
  'gate-arch': { w: 158, h: 159, origin: [79, 159], note: 'The Firmament\'s stone arch round the golden gate: four stepped cream ribs, the opening 120 wide with its round top 40 above the spring line, the spring line 100 above the floor. Bottom middle sits on the gate\'s floor. Hides the code-drawn peaked roof.' },
  target: { w: 40, h: 12, note: 'A drop target lying flat, the length of one target in a bank of four (2 px in at each end so they read as pieces); the game turns it to the target\'s angle. Lit from above evenly so it reads either way up. Stone with an ember crack for the Inferno (target@inferno), iron-banded wood for Mortal Realm (target@mortal-realm); the tables above each share it.' },
  shield: { w: 14, h: 56, origin: [7, 28], note: 'A drop target as a golden shield seen side on, facing left: convex face with a boss, flat back with a grip. Mirrored for targets on the right. Only the Firmament has one (shield@firmament).' },
  gate: { w: 54, h: 132, origin: [0, 132], note: 'One leaf of the Firmament\'s golden gate: gold scrollwork on a see-through ground, hinge on the left, arched top rising to where the leaves meet. Mirrored for the right leaf.' },
  'item-springheelShorts': { w: 46, h: 34, note: 'On a shop card, the Springheel diaper: gold, seen from the front like the diaper Stinker wears.' },
  'item-springheelShorts-small': { w: 22, h: 16, note: 'The same diaper in a HUD item slot and on the title screen.' },
  'item-hourglassShorts': { w: 46, h: 34, note: 'On a shop card, the Hourglass diaper: plain hourglass blue, seen from the front like the diaper Stinker wears.' },
  'item-hourglassShorts-small': { w: 22, h: 16, note: 'The same diaper in a HUD item slot and on the title screen.' },
  'item-gildedHalo': { w: 48, h: 26, note: 'The Gilded Halo on a shop card: a whole gold halo with glints of light.' },
  'item-gildedHalo-small': { w: 24, h: 14, note: 'The Gilded Halo in a HUD item slot and on the title screen.' },
  'item-crackedHalo': { w: 48, h: 26, note: 'The Cracked Halo on a shop card: a gold halo with about a third broken away.' },
  'item-crackedHalo-small': { w: 24, h: 14, note: 'The Cracked Halo in a HUD item slot and on the title screen.' },
  'item-timelessTrousers': { w: 46, h: 34, note: 'On a shop card, the Timeless diaper: hourglass blue with a small gold hourglass, seen from the front like the diaper Stinker wears.' },
  'item-timelessTrousers-small': { w: 22, h: 16, note: 'The same diaper in a HUD item slot and on the title screen.' },
  'item-spareHorns': { w: 46, h: 39, note: 'Spare Horns on a shop card: the demon\'s two horns, backlit with a see-through amber glow.' },
  'item-spareHorns-small': { w: 26, h: 21, note: 'Spare Horns in a HUD item slot and on the title screen.' },
  door: { w: 84, h: 16, origin: [8, 8], note: 'The swinging exit door, lying flat with its hinge pin at the origin and the door running right from it. Its far end is 74 px from the pin. The game turns it about the pin.' },
  'wall-joint': { w: 28, h: 28, note: 'A stone capital or boss, drawn where two walls meet at an angle and where a wall ends. Seen from the front, symmetric.' },
  bumper: { w: 64, h: 64, frames: 4, fps: 8, note: 'A bumper. The round part should be 50 px across, the bumper in play; glow and flames can spill over.' },
  flipper: { w: 96, h: 32, frames: 4, fps: 6, origin: [14, 16], note: 'The left flipper, lying flat and pointing right, pivot at the origin. The right one is this, mirrored. In play it is 88 x 22 px.' },
  crystal: { w: 24, h: 32, frames: 8, fps: 10, note: 'A soul crystal, bobbing in place. About 18 x 24 px of crystal. The game draws its soft glow behind it.' },

  // The demon
  // The head is the ball: 26 px across, the
  // physics ball's size. Walk and stand put their feet on the bottom row: the game holds a
  // standing demon's position 26 px above the floor, so their origin sits in the head.
  'demon-ball': { w: 28, h: 28, note: 'Curled up: only the round head shows, face on, horns up. 26 px across, the size of the physics ball; the game spins it as it rolls. Turns grey when its jump is spent.' },
  // Stinker, the first climber (src/characterList.js). It wears a big purple diaper in every pose
  // that shows its body; the game recolours the purple for the legs item worn (see OUTFIT_HUES), so
  // there's one sheet per pose. The other climbers' sprites are listed below the art list.
  'demon-leap': { w: 32, h: 32, origin: [19, 15], outfit: true, note: 'Uncurled mid air-jump, diving to the right (mirrored for left), body trailing behind, in its diaper. Origin at the middle of the head, where the ball was.' },
  'demon-walk': { w: 28, h: 36, frames: 4, fps: 10, origin: [16, 9], outfit: true, note: 'Walking to the right along a platform (mirrored for left), in its diaper. Feet on row 34, the last but one: 26 px below the origin.' },
  'demon-stand': { w: 28, h: 36, origin: [16, 9], outfit: true, note: 'Standing, facing right, lined up with demon-walk. Used for the moment before walking off and for climbing out of the horde.' },
  angel: { w: 48, h: 60, frames: 4, fps: 9, origin: [33, 24], outfit: true, note: 'The redeemed demon, light blue with big white wings, a halo and its diaper, flapping. Faces right; floats up off the top of the screen. Origin lined up with demon-stand\'s, so the head stays put.' },

  'title-demon': { w: 108, h: 133, frames: 5, fps: 6, origin: [53, 64], outfit: true, note: 'Stinker on the title screen, in the gold circle (about 190 px across): big, facing you, small mouth, breathing. Every climber\'s title strips share this box and origin. Origin at the middle of the body; the game bobs it gently.' },
  'title-demon-smile': { w: 108, h: 133, frames: 9, fps: 8, loop: false, origin: [53, 64], outfit: true, note: 'Played now and then between idle loops: a wide smile with squinting eyes, then back. Same box and origin as title-demon, and it starts and ends on title-demon\'s first frame, so nothing jumps.' },
  'title-demon-yawn': { w: 108, h: 133, frames: 13, fps: 8, loop: false, origin: [53, 64], outfit: true, note: 'Like title-demon-smile: a big yawn, eyes shut and arms up.' },
  'title-demon-blink': { w: 108, h: 133, frames: 5, fps: 12, loop: false, origin: [53, 64], outfit: true, note: 'Like title-demon-smile: a blink.' },

  // What a climber wears on its head, the same for all of them (src/characters.js puts it on the head anchor of each frame)
  'stinker-gildedHalo': { w: 17, h: 7, origin: [8, 7], note: 'The Gilded Halo floating over Stinker\'s head in play and on the ball.' },
  'stinker-crackedHalo': { w: 17, h: 7, origin: [8, 7], note: 'The Cracked Halo over Stinker\'s head: about a third broken away.' },
  'stinker-spareHorns': { w: 19, h: 9, origin: [10, 9], note: 'The Spare Horns: a second pair, standing up from behind Stinker\'s head.' },
  'stinker-gildedHalo-big': { w: 49, h: 15, origin: [24, 15], note: 'The Gilded Halo over the title screen\'s Stinker.' },
  'stinker-crackedHalo-big': { w: 49, h: 15, origin: [24, 15], note: 'The Cracked Halo over the title screen\'s Stinker.' },
  'stinker-spareHorns-big': { w: 70, h: 27, origin: [35, 27], note: 'The Spare Horns on the title screen\'s Stinker.' },

  // The horde
  horde: { w: 28, h: 28, note: 'One head in the horde\'s pile, curled up like the demon. Without it the pile uses demon-ball. Rows of heads 20 px apart, darker with depth, each churning on its own; the arms that grab you are still drawn in code.' },
};

// The other climbers: the same poses as Stinker, so the same sizes and anchors; their title extras
// and the icons of the suits and dresses their legs items become.
{
  const [first, ...others] = CHARACTERS;
  for (const c of others) {
    for (const [pose, key] of Object.entries(c.keys)) {
      if (pose !== 'title') ART[key] = { ...ART[first.keys[pose]], note: `${c.name}: like ${first.keys[pose]}.` };
    }
    ART[c.keys.title] = { ...ART[first.keys.title], frames: c.idle, note: `${c.name} on the title screen, idling: like ${first.keys.title}.` };
    for (const [name, frames] of Object.entries(c.extras)) {
      ART[`${c.keys.title}-${name}`] = { ...ART[`${first.keys.title}-smile`], frames, fps: name === 'blink' ? 12 : 8, note: `${c.name} on the title screen, now and then: ${name}. Starts and ends on the idle pose.` };
    }
  }
  const ICONS = { '-suit': [[32, 40], [16, 20]], '-dress': [[34, 42], [17, 21]] };
  for (const [icon, [[w, h], [sw, sh]]] of Object.entries(ICONS)) {
    for (const id of ['springheelShorts', 'hourglassShorts', 'timelessTrousers']) {
      ART[`item-${id}${icon}`] = { w, h, note: `On a shop card, the ${id} item as a ${icon.slice(1)} seen from the front (art/pixel/items.mjs).` };
      ART[`item-${id}${icon}-small`] = { w: sw, h: sh, note: 'The same in a HUD item slot and on the title screen.' };
    }
  }
}

const sheets = import.meta.glob('../assets/sprites/*.png', { eager: true, query: '?url', import: 'default' });

/** Which art files are present, by key. */
export const present = new Set();

/** Spec for a key, variants (bumper@inferno) and recoloured outfits (demon-walk~gold) included. */
export const spec = (key) => ART[key.split('~')[0].split('@')[0]];

/** The colours an outfit (diaper, suit, dress) is recoloured to, as hues. The art's own is purple. */
export const OUTFIT_HUES = { gold: 46, blue: 191 };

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

/** Once loaded: crisp pixels, the recoloured outfits and an animation for each sheet that has frames. */
export function setUpArt(scene) {
  for (const key of [...present]) {
    if (!spec(key).outfit || key.includes('~')) continue;
    for (const [colour, hue] of Object.entries(OUTFIT_HUES)) {
      const k = `${key}~${colour}`;
      if (!scene.textures.exists(k)) scene.textures.addSpriteSheet(k, recolourOutfit(scene.textures.get(key).getSourceImage(), hue), { frameWidth: spec(key).w, frameHeight: spec(key).h });
      present.add(k);
    }
  }
  for (const key of present) {
    const tex = scene.textures.get(key);
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    const s = spec(key);
    const frames = tex.frameTotal - 1; // Phaser counts a whole-image frame too
    if (frames > 1 && !s.still && !scene.anims.exists(key)) {
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, {}), frameRate: s.fps ?? 8, repeat: s.loop === false ? 0 : -1 });
    }
  }
}

/** A copy of a sheet with the outfit's purple turned to `hue`, shading kept. Horns (a duller wine) and the angel's blue are left alone. */
function recolourOutfit(img, hue) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height);
  const d = px.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const [h, s, l] = toHsl(d[i], d[i + 1], d[i + 2]);
    if (h < 250 || h > 312 || s < 0.25) continue;
    // Gold reads best a touch lighter and richer than the purple it replaces. Dark purples (Xerxes'
    // tux) are lifted further, or the gold goes olive and the blue goes teal.
    const lift = Math.max(0, 0.35 - l);
    const light = hue < 90 ? Math.min(0.92, l * 1.15 + 0.04 + lift * 0.7) : l + lift * 0.5;
    const [r, gg, b] = fromHsl(hue, Math.min(1, s * 1.1), light);
    d[i] = r;
    d[i + 1] = gg;
    d[i + 2] = b;
  }
  g.putImageData(px, 0, 0);
  return c;
}

function toHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
  if (!d) return [0, 0, l];
  const h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, l > 0.5 ? d / (2 - M - m) : d / (M + m), l];
}

function fromHsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return [f(0), f(8), f(4)];
}

/** The key to use for `base` on a table: its own version if there is one, else the shared one. */
export function artFor(base, tableArt) {
  for (let t = tableArt; t; t = SHARES[t]) if (present.has(`${base}@${t}`)) return `${base}@${t}`;
  return present.has(base) ? base : null;
}

/** Tables with no art of their own borrow from these: the floor below Mortal Realm, then the other lower tables, dress like the Inferno. */
const SHARES = { 'lower-top': 'lower', lower: 'inferno', 'upper-top': 'upper', upper: 'mortal-realm' };

/** A sprite for `key`, scaled and anchored as the art list says, playing its animation. */
export function addSprite(scene, key, x = 0, y = 0, { startFrame = 0 } = {}) {
  const s = spec(key);
  const [ox, oy] = s.origin ?? [s.w / 2, s.h / 2];
  const sprite = scene.add.sprite(x, y, key, 0).setOrigin(ox / s.w, oy / s.h).setScale(s.scale ?? ART_SCALE);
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
