// The climbers: which one is picked, what its legs items are called, and dressing it. The outfit's
// colour (diaper, suit or dress) comes from the legs item worn, and the head item (a halo or spare
// horns) is a small sprite set on the head in every frame. Where the head is in each frame was found
// when the art was built (art/pixel/characters.mjs) and is kept in characterHeads.json.
import { addSprite, present } from './art.js';
import { CHARACTERS } from './characterList.js';
import HEADS from './characterHeads.json';

export { CHARACTERS };

const PICKED = 'flipper-ascent.character';
let picked = CHARACTERS[0].id;
try {
  const id = localStorage.getItem(PICKED);
  if (CHARACTERS.some((c) => c.id === id)) picked = id;
} catch { /* keep the default */ }

/** The climber picked on the title screen, remembered between visits. */
export const character = () => CHARACTERS.find((c) => c.id === picked);

/** Picks the climber `step` places on from the current one, wrapping round. */
export function pickNext(step) {
  const i = CHARACTERS.findIndex((c) => c.id === picked);
  picked = CHARACTERS[(i + step + CHARACTERS.length) % CHARACTERS.length].id;
  try { localStorage.setItem(PICKED, picked); } catch { /* keep it in memory only */ }
  return character();
}

/** Outfit colour by legs item: Springheel gold, the hourglass blues for slowing time. Purple is none. */
const COLOUR = { springheelShorts: 'gold', hourglassShorts: 'blue', timelessTrousers: 'blue' };

/** The sheet to use for `key` in the outfit colour the legs item `legs` gives (an item id, or null). */
export function outfitKey(key, legs) {
  const colour = COLOUR[legs];
  return colour && present.has(`${key}~${colour}`) ? `${key}~${colour}` : key;
}

/** Shows `key` in the right outfit colour on `sprite`, keeping its place in the animation. */
export function dressSprite(sprite, key, legs) {
  const want = outfitKey(key, legs);
  if (sprite.texture.key === want) return;
  const frame = Number(sprite.frame.name) || 0;
  if (sprite.scene.anims.exists(want)) sprite.play({ key: want, startFrame: frame });
  else sprite.setTexture(want, frame);
}

const ANGELS = new Set(CHARACTERS.map((c) => c.keys.angel));

/**
 * The sprites for a head item, hidden: halos float in front of the head, spare horns stand behind it.
 * `big` for the title screen's climber. Add them to the same parent as the climber's sprite.
 */
export function addHeadItems(scene, big) {
  const make = (id) => {
    const key = `stinker-${id}${big ? '-big' : ''}`;
    return present.has(key) ? addSprite(scene, key).setVisible(false) : null;
  };
  return { gildedHalo: make('gildedHalo'), crackedHalo: make('crackedHalo'), spareHorns: make('spareHorns') };
}

/**
 * Puts the head item `id` (or none) on `sprite`'s head for the frame it's showing, and hides the rest.
 * The angel has its own halo, so it wears no other; spare horns still show.
 */
export function placeHeadItem(items, id, sprite) {
  for (const [k, item] of Object.entries(items)) if (item && k !== id) item.setVisible(false);
  const item = items[id];
  if (!item) return;
  const key = sprite.texture.key.split('~')[0].split('@')[0];
  const heads = HEADS[key];
  const isHalo = id !== 'spareHorns';
  if (!sprite.visible || !heads || (isHalo && ANGELS.has(key))) {
    item.setVisible(false);
    return;
  }
  const [cx, top, width, tip] = heads[Number(sprite.frame.name) || 0] ?? heads[0];
  const big = width > 40;
  // Halos float just over the horn tips; the horns' bases sit inside the head's outline, below its crown.
  const x = cx;
  const y = isHalo ? tip - (big ? 3 : 1) : top + (big ? 16 : 3);
  // From the frame's pixel (x, y) to the parent's space, through the sprite's origin, flip, scale and turn.
  const fx = sprite.flipX ? sprite.frame.width - x : x;
  const dx = (fx - sprite.displayOriginX) * sprite.scaleX;
  const dy = (y - sprite.displayOriginY) * sprite.scaleY;
  const cos = Math.cos(sprite.rotation), sin = Math.sin(sprite.rotation);
  item.setVisible(true)
    .setPosition(sprite.x + dx * cos - dy * sin, sprite.y + dx * sin + dy * cos)
    .setRotation(sprite.rotation)
    .setScale(sprite.scaleX, sprite.scaleY)
    .setFlipX(sprite.flipX);
}
