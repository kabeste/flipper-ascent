// Things the demon can wear. Two slots, head and legs; buying for a full slot replaces what's there.
// Placeholder names and looks: easy to change here. Legs items are what the picked climber wears
// (src/characterList.js): the Springheel Diaper on Stinker is the Springheel Suit on Xerxes.
import { addSprite, artFor } from './art.js';
import { character } from './characters.js';
import { HORN_COLORS, hornPair } from './hornArt.js';
export const ITEMS = {
  crackedHalo: {
    name: 'Cracked Halo', slot: 'head', cost: 1, power: 'shield',
    text: 'Saves you from one drain, then shatters.',
  },
  gildedHalo: {
    name: 'Gilded Halo', slot: 'head', cost: 3, power: 'shield', recharges: true,
    text: 'Saves you from one drain on every table you enter, even after a fall.',
  },
  spareHorns: {
    name: 'Spare Horns', slot: 'head', cost: 2, power: 'life',
    text: 'The horde takes these instead of a life.',
  },
  springheelShorts: {
    get name() { return `Springheel ${character().outfit}`; }, slot: 'legs', cost: 1, power: 'doubleJump',
    text: 'Two air-jumps before you need a flipper or bumper again.',
  },
  hourglassShorts: {
    get name() { return `Hourglass ${character().outfit}`; }, slot: 'legs', cost: 1, power: 'slow',
    text: 'Press Enter to slow time once. Then it crumbles.',
  },
  timelessTrousers: {
    get name() { return `Timeless ${character().outfit}`; }, slot: 'legs', cost: 3, power: 'slow', recharges: true,
    text: 'Press Enter to slow time, once on every table you enter.',
  },
};

export const SLOT_NAMES = { head: 'Head', legs: 'Legs' };

/**
 * The two shops of a run and what they stock. Stock is fixed for the run: a revisit shows
 * the same items, with gaps where you bought something.
 */
export function stockShops(rng = Math.random) {
  const ids = Object.keys(ITEMS);
  const cheap = ids.filter((id) => ITEMS[id].cost === 1);
  // The second shop always has at least one item the first one didn't.
  let second;
  do second = shuffle(ids, rng).slice(0, 3);
  while (second.every((id) => cheap.includes(id)));
  return [
    { after: 'The Inferno', name: 'The Brimstone Bazaar', items: shuffle(cheap, rng).slice(0, 3) },
    { after: 'Mortal Realm', name: 'The Pale Pawnshop', items: second },
  ];
}

/** The last stop, past the Firmament: one item at each price, to cast down to the next climber. */
export function castShop(rng = Math.random) {
  const ids = Object.keys(ITEMS);
  const pick = (cost) => shuffle(ids.filter((id) => ITEMS[id].cost === cost), rng)[0];
  return { name: 'The Brink of Heaven', cast: true, items: [pick(1), pick(2), pick(3)] };
}

// The item cast down for the next climber. Kept in the browser, so it waits even if the page
// is closed; the next run takes it and it's gone.
const BEQUEST = 'flipper-ascent.bequest';
let held = null; // in case the browser won't let us store it: then it lasts until the page closes

export function bequest() {
  let id = held;
  try {
    id = localStorage.getItem(BEQUEST) ?? held;
  } catch { /* storage blocked (private windows, some frames) */ }
  return ITEMS[id] ? id : null;
}

export function castDown(id) {
  held = id;
  try { localStorage.setItem(BEQUEST, id); } catch { /* keep it in memory only */ }
}

export function takeBequest() {
  const id = bequest();
  held = null;
  try { localStorage.removeItem(BEQUEST); } catch { /* ignore */ }
  return id;
}

function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A small picture of an item, about 2 * size across, centred on (x, y). */
/** Pixel art from rows of letters (src/hornArt.js), `px` screen pixels per art pixel, centred on x, y. */
function drawPixels(g, { rows, colors }, x, y, px, alpha) {
  const x0 = Math.round(x - (rows[0].length * px) / 2);
  const y0 = Math.round(y - (rows.length * px) / 2);
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (colors[ch] === undefined) return;
    g.fillStyle(colors[ch], alpha).fillRect(x0 + c * px, y0 + r * px, px, px);
  }));
}

/**
 * An item's sprite, if it has art: `item-<id>.png` for the shop cards (legs items: `item-<id>-suit.png` and
 * so on, as the picked climber wears them), `item-<id>-small.png` for the
 * HUD's slots and the title screen. Null without art, so the caller can draw it in code instead.
 */
export function addItemSprite(scene, id, x, y, small, alpha = 1) {
  const icon = ITEMS[id].slot === 'legs' ? character().icon : ''; // a diaper, suit or dress
  const key = artFor(`item-${id}${icon}${small ? '-small' : ''}`);
  return key ? addSprite(scene, key, x, y).setAlpha(alpha) : null;
}

export function drawItem(g, id, x, y, size = 10, alpha = 1) {
  const s = size / 10;
  const gold = 0xf2c14e;
  const cloth = 0x6f4fb0;
  const accent = 0x7fe8ff;
  const shorts = (long) => {
    const legH = long ? 16 : 9;
    g.fillStyle(cloth, alpha);
    g.fillRect(x - 9 * s, y - 8 * s, 18 * s, 5 * s);
    g.fillPoints([
      { x: x - 9 * s, y: y - 3 * s }, { x: x - 1 * s, y: y - 3 * s },
      { x: x - 2 * s, y: y - 3 * s + legH * s }, { x: x - 9 * s, y: y - 3 * s + legH * s },
    ], true);
    g.fillPoints([
      { x: x + 1 * s, y: y - 3 * s }, { x: x + 9 * s, y: y - 3 * s },
      { x: x + 9 * s, y: y - 3 * s + legH * s }, { x: x + 2 * s, y: y - 3 * s + legH * s },
    ], true);
  };
  const hourglass = (cx, cy) => {
    g.fillStyle(accent, alpha);
    g.fillTriangle(cx - 4 * s, cy - 6 * s, cx + 4 * s, cy - 6 * s, cx, cy);
    g.fillTriangle(cx - 4 * s, cy + 6 * s, cx + 4 * s, cy + 6 * s, cx, cy);
  };
  switch (id) {
    case 'crackedHalo':
      g.lineStyle(3 * s, gold, alpha);
      g.beginPath();
      g.arc(x, y, 9 * s, 0.5, Math.PI * 2 - 0.3);
      g.strokePath();
      g.lineStyle(1.5 * s, gold, alpha).lineBetween(x + 9 * s, y - 2 * s, x + 5 * s, y + 1 * s);
      break;
    case 'gildedHalo':
      g.lineStyle(3 * s, gold, alpha).strokeCircle(x, y, 9 * s);
      g.lineStyle(1 * s, 0xfff1c4, alpha).strokeCircle(x, y, 5.5 * s);
      break;
    case 'spareHorns':
      drawPixels(g, { rows: hornPair(Math.round(size * 1.8)), colors: HORN_COLORS }, x, y, 1, alpha); // 1x, sized to the icon
      break;
    case 'springheelShorts':
      shorts(false);
      g.lineStyle(1.5 * s, accent, alpha).strokePoints([
        { x: x - 6 * s, y: y + 10 * s }, { x: x - 2 * s, y: y + 7 * s }, { x: x + 2 * s, y: y + 10 * s }, { x: x + 6 * s, y: y + 7 * s },
      ]);
      break;
    case 'hourglassShorts':
      shorts(false);
      hourglass(x, y - 1 * s);
      break;
    case 'timelessTrousers':
      shorts(true);
      hourglass(x, y + 1 * s);
      break;
    default:
  }
}
