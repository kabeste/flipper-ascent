# Swapping in art

Everything in the game is drawn in code until a sprite replaces it. To replace a piece, save a
PNG named after its key into `assets/sprites/` and reload the game. Remove the PNG and the code
drawing comes back. The full list, with exact sizes, is `ART` in `src/art.js`.

## The rules

- **Scale:** every art pixel is drawn as 2 × 2 screen pixels (`ART_SCALE` in `src/art.js`).
  Sizes below are in art pixels.
- **Animations:** frames go side by side in one row, no gaps or padding. A 4-frame 32 × 32
  sprite is one 128 × 32 PNG. Aseprite: *Export Sprite Sheet*, layout *Horizontal Strip*.
- **Facing:** characters face **right**; the game mirrors them for left.
- **Origin:** the point that sits on the object's position. The middle of the frame unless the
  table says otherwise.
- **Per table:** `bumper@inferno.png` is used in the Inferno only; `bumper.png` everywhere
  else. Table keys: `inferno`, `lower` (the two generated tables below Mortal Realm),
  `mortal-realm`, `upper` (the two above it), `firmament`. Any sprite can have per-table
  versions.
- A PNG whose name isn't on the list is ignored, with a warning in the browser console.

## The list

| Key | Frame (art px) | Frames | Origin | What it is |
|---|---|---|---|---|
| `table` | 270 × 480 | 1 | top left | The floor of a whole table, behind everything. The walls are still drawn on top, so leave them out. Usually per table: `table@inferno.png`. |
| `bumper` | 32 × 32 | 4, 8 fps, loops | middle | The round part should be 25 px across; glow and flames can spill over. Swells and flashes when hit. |
| `flipper` | 48 × 16 | 1 | 7, 8 (the pivot) | The left flipper lying flat, pointing right from its pivot. In play it is 44 × 11 art px. |
| `crystal` | 12 × 16 | 4, 8 fps, loops | middle | A soul crystal; the game bobs it up and down. |
| `demon-ball` | 18 × 18 | 1 | middle | Curled into a ball, upright: the game spins it. The ball is 13 px across; horns can stick out. Tinted grey when its jump is spent. |
| `demon-leap` | 24 × 32 | 1 | middle | Uncurled mid air-jump, leaping right. |
| `demon-walk` | 24 × 32 | 4, 10 fps, loops | middle | Walking right along a platform. |
| `demon-stand` | 24 × 32 | 1 | middle | Standing, facing right. |
| `angel` | 40 × 40 | 4, 9 fps, loops | middle | The redeemed demon: light blue, wings, halo, flapping. |
| `horde` | 16 × 56 | 4, 6 fps, loops | 8, 4 (top of the head) | One member of the horde, body running down out of sight. They stand 8 px apart, bobbing out of step. The grabbing arms are still drawn in code. |

To add a new kind of sprite, add it to `ART` in `src/art.js` and draw it where the game draws
that thing now.

## What's in there now

- `bumper@inferno.png`: the brazier test sprite (drawn by `art/pixel/brazier.mjs`).

## Not on the list yet

Still drawn only in code: walls, slingshots, the exit platform, Mortal Realm's door, drop
targets, the pipes between tables, the HUD, items and shop cards, and the demon on the title
screen.
