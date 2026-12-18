// The climbers you can pick on the title screen. All three are the same chibi demon, dressed
// differently; nothing about play changes. A new one is a new entry here, its art in assets/sprites
// (built by art/pixel/characters.mjs) and its item icons (art/pixel/items.mjs).
//
// - keys: the sprite for each pose. The ball is the head alone; leap, walk, stand and angel are the
//   side view; title is the big front view on the title screen, idling.
// - extras: what it does now and then on the title screen, each played once from and back to the
//   idle pose: title key + '-' + name, with its frame count. idle: frames in the idle loop.
// - outfit: what its legs items are called and drawn as: Springheel <outfit> and so on, with icons
//   item-<id><icon>.png. The purple of the outfit is recoloured for the item worn.
export const CHARACTERS = [
  {
    id: 'stinker', name: 'Stinker', outfit: 'Diaper', icon: '',
    keys: { ball: 'demon-ball', leap: 'demon-leap', walk: 'demon-walk', stand: 'demon-stand', angel: 'angel', title: 'title-demon' },
    idle: 5, extras: { smile: 9, yawn: 13, blink: 5 },
  },
  {
    id: 'xerxes', name: 'Xerxes', outfit: 'Suit', icon: '-suit',
    keys: { ball: 'xerxes-ball', leap: 'xerxes-leap', walk: 'xerxes-walk', stand: 'xerxes-stand', angel: 'xerxes-angel', title: 'xerxes-title' },
    idle: 4, extras: { cuffs: 13, tie: 9, blink: 5 },
  },
  {
    id: 'rosalee', name: 'Rosalee', outfit: 'Dress', icon: '-dress',
    keys: { ball: 'rosalee-ball', leap: 'rosalee-leap', walk: 'rosalee-walk', stand: 'rosalee-stand', angel: 'rosalee-angel', title: 'rosalee-title' },
    idle: 5, extras: { smooth: 9, smile: 9, blink: 5 },
  },
];
