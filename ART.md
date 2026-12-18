# Swapping in art

Everything in the game is drawn in code until a sprite replaces it. To replace a piece, save a
PNG named after its key into `assets/sprites/` and reload the game. Remove the PNG and the code
drawing comes back. The full list, with exact sizes, is `ART` in `src/art.js`.

## The rules

- **Scale:** one art pixel is one screen pixel (`ART_SCALE` in `src/art.js` is 1), so every
  sprite shares the same pixel size. Draw each one at the size it appears in play. An entry
  can set its own `scale`, but mixed pixel sizes look patchy.
- **Animations:** frames go side by side in one row, no gaps or padding. A 4-frame 32 × 32
  sprite is one 128 × 32 PNG. Aseprite: *Export Sprite Sheet*, layout *Horizontal Strip*.
- **Facing:** characters face **right**; the game mirrors them for left.
- **Origin:** the point that sits on the object's position. The middle of the frame unless the
  table says otherwise.
- **Per table:** `bumper@inferno.png` is used in the Inferno only; `bumper.png` everywhere
  else. Table keys: `inferno`, `lower` (the first generated table above the Inferno),
  `lower-top` (the generated table just below Mortal Realm), `mortal-realm`, `upper` (the two
  above it), `upper-top` (the one just under the Firmament), `firmament`. Any sprite can have per-table versions. Tables with nothing of their
  own borrow (`SHARES` in `src/art.js`): `lower-top` from `lower`, `lower` from `inferno`,
  `upper-top` from `upper`, and `upper` from `mortal-realm`, so `bumper@inferno.png` dresses all three lower tables and
  `wall@mortal-realm.png` the two upper ones too.
- A PNG whose name isn't on the list is ignored, with a warning in the browser console.

## The list

| Key | Frame (art px) | Frames | Origin | What it is |
|---|---|---|---|---|
| `table` | 500 × 940 | 1 | top left, at the walls' corner (20, 20) | The floor of a table, behind everything: the playfield inside the side walls, down to the foot. Leave the rounded top-left corner (radius 200) clear; the game mirrors the image on tables whose rounded corner is top right. Walls are drawn on top. Usually per table: `table@inferno.png`. |
| `bumper` | 64 × 64 | 4, 8 fps, loops | middle | The round part should be 50 px across; glow and flames can spill over. Swells and flashes when hit. |
| `flipper` | 96 × 32 | 4 | 14, 16 (the pivot) | The left flipper lying flat, pointing right from its pivot. In play it is 88 × 22 px. |
| `crystal` | 24 × 32 | 8, 10 fps, loops | middle | A soul crystal; the game bobs it up and down and draws its soft glow behind it. |
| `demon-ball` | 28 × 28 | 1 | middle | Curled up: only the round head shows, face on, horns up. The head is 26 px across, the size of the physics ball. The game spins it, and turns it grey when its jump is spent. |
| `demon-leap` | 32 × 32 | 1 | 19, 15 (middle of the head) | Uncurled mid air-jump, diving right, body trailing behind the head, in its diaper. |
| `demon-walk` | 28 × 36 | 4, 10 fps, loops | 16, 9 | Walking right along a platform, in its diaper. Feet on row 34: the game holds a standing demon's position 26 px above the floor. |
| `demon-stand` | 28 × 36 | 1 | 16, 9 | Standing, facing right, lined up with `demon-walk`. |
| `angel` | 48 × 60 | 4, 9 fps, loops | 33, 24 | The redeemed demon: light blue, big white wings, halo and diaper, flapping. Origin lined up with `demon-stand`'s so the head doesn't jump. |
| `title-demon` | 108 × 133 | 5, 6 fps, loops | 53, 64 (middle of the body) | Stinker in the title screen's gold circle: big, facing you, small mouth, breathing, in its diaper. The game bobs it gently. |
| `title-demon-smile`, `-yawn`, `-blink` | 108 × 133 | 9, 13 and 5; once | 53, 64 | Every few seconds between idle loops, one at random: a wide smile, a big yawn, a blink. Lined up with `title-demon`, each starts and ends on its pose. Without them, Stinker only idles. |
| `stinker-gildedHalo`, `stinker-crackedHalo`, `stinker-spareHorns` | 17 × 7, 17 × 7, 19 × 9 | 1 | bottom middle | The head item a climber wears, set on its head in every frame (and on the ball, turning with it). `-big` versions (49 × 15, 49 × 15, 70 × 27) for the title screen. Halos float over the horns; spare horns stand behind the head. |
| `xerxes-*`, `rosalee-*` | as Stinker's | as Stinker's | as Stinker's | The other climbers (`src/characterList.js`): `-ball`, `-leap`, `-walk`, `-stand`, `-angel` like `demon-ball` and so on, `-title` and its extras (`-title-cuffs`, `-tie`, `-blink`; `-title-smooth`, `-smile`, `-blink`) like `title-demon`. Their entries are made from Stinker's in `src/art.js`, so they must keep its sizes and anchors. |
| `item-<legs id>-suit`, `-dress` (and `-small`) | 32 × 40 and 16 × 20; 34 × 42 and 17 × 21 | 1 | middle | The legs items as Xerxes' suits and Rosalee's dresses, for the shop, HUD and title. |
| `horde` | 28 × 28 | any, loops | middle | One head in the horde's pile, curled up like the demon. Without it, the pile uses `demon-ball`. Heads sit 20 px apart in rows 12 px apart (3 rows in play, 4 on the title screen), darkened with depth, each bobbing, swaying and turning on its own. The grabbing arms are still drawn in code. |
| `wall` | 32 × 20 | 1 | middle | A stretch of wall, lying flat: its length runs left to right and repeats seamlessly. Tiled along every wall, turned to its angle and centred on it, so it stands as a pillar on the side walls and bends into an arch rib round the curved top corner. Symmetric top to bottom. |
| `wall-joint` | 28 × 28 | 1 | middle | A carved stone boss, drawn where walls meet at an angle and where a wall ends. Seen from the front, symmetric. |
| `plunger` | 24 × 10 | 1 | top middle | The launcher's head: a gold cup the ball sits in, with a neck onto the rod. Its top edge is where the ball rests. Used in the launch lane and in each exit shaft, which fires the demon up to the next table. |
| `plunger-rod` | 4 × 8 | 1 | top middle | The launcher's gold rod, upright, repeating top to bottom; tiled from the head down to the mount. |
| `plunger-coil` | 20 × 8 | 1 | top middle | One coil of the launcher's spring, tilted like a helix. Six are stacked down the rod, and the game squeezes the spring by spacing them closer, never by stretching. |
| `plunger-base` | 26 × 6 | 1 | top middle | The gold mount the spring stands on. |
| `platform` | 32 × 12 | 1 | left, row 4 | The gold exit platform, lying flat. Repeats seamlessly left to right and is tiled along the whole platform, the Firmament's gate floor included. The plate the demon stands on is rows 1–7, centred on row 4. |
| `item-<id>` | about 48 × 48 | 1 | middle | A shop item on its shop card, e.g. `item-springheelShorts.png` (46 × 34). Ids are in `src/items.js`. An item without art is drawn in code. |
| `item-<id>-small` | about 22 × 20 | 1 | middle | The same item in a HUD item slot (28 × 24) and on the title screen's note about the next climber's gift. |
| `door` | 84 × 16 | 1 | the hinge pin, (8, 8) | The swinging exit door on Mortal Realm and the tables above it, lying flat with the door running right from its hinge; its far end is 74 px from the pin. The game turns it about the pin, and tints it gold while it blinks a warning before shutting. |
| `doorway` | 20 × 72 | 2 | bottom middle | The back of the doorway, drawn behind the demon: the arch, the dark opening and the jamb the demon passes first. It stands on the exit platform at the shaft end. Frame 0 for an exit on the right, frame 1 for one on the left. |
| `shield` | 14 × 56 | 1 | centre | A drop target as a golden shield seen side on, facing left (mirrored on the right). Only the Firmament has them (`shield@firmament`). |
| `target` | 40 × 12 | 1 | centre | A drop target lying flat, one of a bank of four; the game turns it to the target's angle. Lit evenly from above so it reads either way up. `target@inferno` (stone) and `target@mortal-realm` (wood) cover the tables above them too. |
| `gate-arch` | 158 × 159 | 1 | bottom middle | The Firmament's stone arch round the gate: four stepped cream ribs. Its opening is 120 wide, the round top 40 above the spring line, the spring line 100 above the gate floor. Stands in for the code-drawn peaked roof. |
| `gate` | 54 × 132 | 1 | bottom left (the hinge) | One leaf of the Firmament's golden gate: gold scrollwork on a see-through ground, so the light inside shows through. Hinge on the left, arched top rising to where the leaves meet; mirrored for the right leaf. It narrows toward its hinge as it swings open. |
| `doorway-front` | 20 × 72 | 2 | bottom middle | The front of the doorway, drawn over the demon: the jamb it passes second, so it walks through. Same canvas as `doorway`; frame 0 is the right jamb, frame 1 the left. |

To add a new kind of sprite, add it to `ART` in `src/art.js` and draw it where the game draws
that thing now.

## What's in there now

- `bumper@inferno.png`: the brazier, 64 × 64 (drawn by `art/pixel/brazier.mjs`).
- `table@lower-top.png`: a dark carved-stone crypt wall for the floor just below Mortal Realm: a
  mitred saint in an arched niche between winged gargoyles, a blank plaque, then plain stone that
  warms toward the bottom.
- `table@inferno.png`: the plain stone from the foot of that wall, tiled up the Inferno and the
  first lower table, with the fire glow only at the bottom, round the flippers.
- Both come from three PixelLab bands (`art/pixel/inferno-table/`), stacked or tiled, toned down
  and cut to the playfield by `art/pixel/inferno-table.mjs`; rerun it after swapping a band.
- `title-demon.png`, `title-demon-smile.png`, `-yawn.png`, `-blink.png`: Stinker facing you for the
  title screen, a PixelLab (create_image_pro) still with the purple diaper part of the body, and four
  PixMiniMax animations of it (idle, smile, yawn, blink; the three extras pinned to end on the still).
  Xerxes' and Rosalee's title strips are the same, from PixelLab edits of Stinker's still (Pro Flash
  edit) animated with PixMiniMax. `art/pixel/characters.mjs` cuts every climber's title strips to
  one shared box from `art/pixel/<id>/front*.png`.
- `xerxes-*.png`, `rosalee-*.png`: the other climbers, built by `art/pixel/characters.mjs` from
  `art/pixel/xerxes/` and `art/pixel/rosalee/`: states "Xerxes", "Rosalee", "Angel Xerxes" and
  "Angel Rosalee" of the same PixelLab character, the same animations as Stinker's, and the ball and
  leap as Pro Flash edits of Stinker's (the ball padded to 32 px, which the edit needs, and cut back).
- The outfit (diaper, tux, dress) is purple in the art. The game recolours it at load for the legs
  item worn (`OUTFIT_HUES` in `src/art.js`): gold for the Springheel item, the hourglass blue for the
  Hourglass and Timeless ones. Only purple of the outfit's hue and strength changes; horns, pink
  flowers and the angel's blue don't. Dark purples are lifted a little so Xerxes' gold doesn't go
  olive. Any sprite whose entry says `outfit: true` gets the two copies.
- The head items (`stinker-*.png`, shared by every climber) are drawn in code by `art/pixel/characters.mjs` (the spare horns are
  the HUD's horn glyph from `src/hornArt.js`). The same script finds the head in every frame of every
  climber's sprite and writes `src/characterHeads.json`, which `src/characters.js` uses to place them.
  Rerun it after changing any climber's sprite.
- `plunger.png`, `plunger-rod.png`, `plunger-coil.png`, `plunger-base.png`: a gold plunger on a gold rod
  with a coiled steel spring and a gold mount (drawn by `art/pixel/plunger.mjs`).
- `crystal.png`: a pale blue diamond in four facets with white mist swirling inside, 8 frames
  (drawn by `art/pixel/crystal.mjs`).
- `flipper.png`: hot steel just out of the forge, glowing orange to cherry red with forged bevels,
  flakes of scale and a cold iron pivot pin; 4 frames of slow heat shimmer (drawn by `art/pixel/flipper.mjs`).
- `bumper@firmament.png`: a golden armillary sphere, 64 × 64: a fixed outer ring and a level horizon ring
  hold two crossed colures and a tilted ecliptic that turn about the polar axis round a glowing pale
  core (drawn by `art/pixel/armillary.mjs`).
- `bumper@mortal-realm.png`: a tuft of overgrown garden, a leafy mound with grass, weeds, a vine,
  wildflowers and two flapping butterflies, for Mortal Realm and the tables above it (drawn by
  `art/pixel/garden-bumper.mjs`).
- `table@mortal-realm.png`: an old garden path of worn cobblestones with moss in the joints, for
  Mortal Realm and the tables above it (drawn by `art/pixel/garden-table.mjs`, which also lays the
  fountain niche over it for `table@upper-top.png`: a marble Greek woman holding a dry terracotta
  jug in a mossy, ivy-hung arch over a dry basin, from a PixelLab image built into
  `art/pixel/garden-table/niche.png` by `art/pixel/garden-table/niche.mjs`).
- `item-<id>.png` and `item-<id>-small.png` for all six items, drawn by `art/pixel/items.mjs`:
  the legs items as diapers seen from the front, like the one Stinker wears: Springheel Diaper gold,
  Hourglass Diaper the hourglass blue, Timeless Diaper the same blue with a small gold hourglass on
  the front; for Xerxes and Rosalee the same three as front-facing suits (jacket, white shirt and tie,
  trousers) and dresses (straps, flared skirt, little pink flowers), `item-<id>-suit.png` and
  `item-<id>-dress.png`; the Gilded Halo
  (a whole gold halo with glints of light), the Cracked Halo (about a third broken away, with
  snapped ends and a fallen shard) and the Spare Horns (the demon's horns from `src/hornArt.js`,
  backlit by a see-through amber glow).
- `door.png`: an oak plank bound by two black iron straps, on an iron hinge knuckle (drawn by
  `art/pixel/door.mjs`).
- `gate-arch.png`, `wall@firmament.png`, `wall-joint@firmament.png`: pale cream stone in stepped ribs,
  after a set of nested arches; the walls and their round bosses share the arch's profile (drawn
  by `art/pixel/firmament.mjs`).
- `table@firmament.png`: white marble slabs with soft grey veins, toned down like the other floors,
  with a little arched recess near each side wall holding a marble statue of the demon as an angel
  (a PixelLab image, mirrored for the right side). Drawn by `art/pixel/firmament-table.mjs`; the
  PixelLab candidates are in `art/pixel/firmament-table/`.
- `target@inferno.png` and `target@mortal-realm.png`: a grey stone block with a glowing ember crack, and a
  wooden block with grain, a knot and two riveted iron straps (drawn by `art/pixel/target.mjs`).
- `shield@firmament.png`: a golden heater shield in profile, with a boss and a grip (drawn by `art/pixel/shield.mjs`).
- `gate.png`: a leaf of wrought gold scrollwork, after a sunlit iron gate (drawn by `art/pixel/gate.mjs`).
- `platform.png`, `doorway.png`, `doorway-front.png`: a riveted gold plate with a row of hanging teeth,
  and a pointed gold arch over a dark opening, split in two layers so the demon walks through it, in the brazier's golds (drawn by `art/pixel/exit.mjs`). Used on every table.
- `wall@mortal-realm.png`, `wall-joint@mortal-realm.png`: a mossy dry-stone garden wall of thin grey
  slabs, and a round fieldstone with a cap of moss, for Mortal Realm (drawn by `art/pixel/mortal-wall.mjs`).
- `wall@inferno.png`, `wall-joint@inferno.png`: a clustered gothic pillar with a carved ring, and a
  round carved boss with an ember at its heart, from two PixelLab images (`art/pixel/inferno-wall/`)
  turned into a seamless strip and a symmetric boss by `art/pixel/inferno-wall.mjs`.
- `demon-ball.png`, `demon-stand.png`, `demon-walk.png`, `demon-leap.png`, `angel.png`: a chibi demon
  with a big round head, made with PixelLab (pixellab.ai) as one side-view character ("Chibi demon
  40"). The ball is its front view's head, cut out. The rest wear a big puffy diaper drawn as part of
  the body: the "Diaper big" state's rotation (stand) and walking-4-frames animation (walk), the
  "Angel diaper" state's PixMiniMax flap (angel), and the old leap frame with the diaper put on by
  PixelLab's image edit (leap). `art/pixel/characters.mjs` cuts them from `art/pixel/stinker/side-*` and
  `angel-flap-*` at the same places as before, so heads and feet stay where the game expects.

## Not on the list yet

Still drawn only in code: slingshots, drop
targets, the pipes between tables, the HUD, and items and shop cards.
