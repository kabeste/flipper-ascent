// Dressing Stinker: the diaper's colour comes from the legs item worn, and the head item (a halo or
// spare horns) is a small sprite set on the head in every frame. Where the head is in each frame was
// found when the art was built (art/pixel/stinker.mjs) and is kept in stinkerHeads.json.
import { addSprite, present } from './art.js';
import HEADS from './stinkerHeads.json';

/** Diaper colour by legs item: Springheel gold, the hourglass blues for slowing time. Purple is none. */
const DIAPER = { springheelShorts: 'gold', hourglassShorts: 'blue', timelessTrousers: 'blue' };

/** The sheet to use for `key` in the diaper the legs item `legs` gives (an item id, or null). */
export function diaperKey(key, legs) {
  const colour = DIAPER[legs];
  return colour && present.has(`${key}~${colour}`) ? `${key}~${colour}` : key;
}

/** Shows `key` in the right diaper on `sprite`, keeping its place in the animation. */
export function dressSprite(sprite, key, legs) {
  const want = diaperKey(key, legs);
  if (sprite.texture.key === want) return;
  const frame = Number(sprite.frame.name) || 0;
  if (sprite.scene.anims.exists(want)) sprite.play({ key: want, startFrame: frame });
  else sprite.setTexture(want, frame);
}

/**
 * The sprites for a head item, hidden: halos float in front of the head, spare horns stand behind it.
 * `big` for the title screen's Stinker. Add them to the same parent as Stinker's sprite.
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
  if (!sprite.visible || !heads || (isHalo && key === 'angel')) {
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
