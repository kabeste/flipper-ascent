# Flipper Ascent: Game Spec

**Pitch:** You're a demon curled into a ball, pinballing your way up out of Hell toward Heaven, with a demon horde waiting below to drag you back.

**Jam:** 5 days, solo dev plus Claude. **Platform:** browser (itch.io), keyboard or touch (phones and tablets, from 1.1). **Tech:** Phaser 4 + Vite, reusing the custom ball physics from Flipper Frenzy (`C:\GameDev\Pinball`).

## Core loop (every few seconds)
Flip, aim for the platform at the top of the table, air-jump to correct the shot or save yourself, repeat.

- **Air-jump:** the demon uncurls, leaps left or right, and curls back up. One jump per airtime, recharged by touching a flipper or bumper.
- **Top platform:** land on it and a short automatic scene plays: uncurl, walk into the launcher, fire into the next table. The player does not control the walk.
- **Arriving:** you pop up the side drain on the same side you left the table below. For 6 seconds after arriving, until you touch a flipper, a drain sends you back up the drain once (ball save; longer in Easy, see Modes).

## Goal
Climb 7 stacked tables: **The Inferno → 2 generated → Mortal Realm → 2 generated → The Firmament**. Get through the gate at the top of the last one: the demon gets a halo and wings, turns light blue, floats away, and you win.

## Tables
- **The Inferno** (hand-made): launch lane on the right, 3 bumpers, exit platform on the right. Teaches the air-jump.
- **Mortal Realm** (hand-made): side drains and a centre drain, exit on the left behind a door that opens when hit and shuts again after 60 s.
- **The Firmament** (hand-made): side and centre drains, 3 bumpers, a golden gate in the middle, in a stepped stone arch, its two leaves hinged at the sides and meeting in the middle. Just outside the arch on each side stand two golden shields (drop targets). In Hard, knock down both shields on a side, then hit that side's leaf to swing it open: three hits to get in from one side. Shields stand back up after 30 s, and one standing up shuts the leaf behind it. In Easy there are no shields: one hit opens a leaf.
- **Generated tables:** a new set every run, built from a seed. Side and centre drains, an exit platform on the left or right, up to 3 bumpers and sometimes one bank of 4 drop targets; about 1 in 20 has no obstacles. The two above Mortal Realm also have its swinging door across the exit, to be knocked open. Everything keeps at least 2 ball widths from everything else. Only seeds the simulated players found fair ship (`tools/vet.js` writes `src/seeds.js`, easiest first): 20–45% of bot balls escape the two below Mortal Realm, 10–20% the two above it. Each run takes its two tables per stretch from the easier half of the list in Easy, the harder half in Hard, and puts the easier one first.
- **Difficulty:** one early run was beaten first try, but playtesters mostly found it hard, so there are two modes (below), defaulting to Easy.

## Climbers

Three to pick from on the title screen: **Stinker** (the default, in a diaper), **Xerxes** (a mature, refined demon with a pointy goatee, in a purple tux with a white shirt and light blue tie) and **Rosalee** (a long purple spaghetti-strap dress with small pink flowers, bare shoulders, a big pink flower tied to one horn). All the same chibi demon species, but each curls into a ball of its own weight, left for the player to discover (nothing on screen says so): Stinker is light (0.8), Rosalee normal (1) and Xerxes heavy (1.25). A heavier ball falls a little faster (gravity × 1 + half the extra weight), bumpers and slingshots throw it less far (kick ÷ weight), and flipper hits and its own jumps push it less (÷ √weight); a lighter one the opposite. The bots get out of the generated tables most often with Stinker and least with Xerxes. The picked one stands front-facing in the title circle with its name in gold under it; small gold arrows just outside the circle cycle through them (wrapping round). Left and right arrow keys already choose the mode there, so the picker is click only. Remembered between visits. Each idles and now and then does one of its extras: Stinker smiles wide, yawns or blinks; Xerxes straightens his cuffs, adjusts his tie or blinks; Rosalee smooths her dress, flashes a big warm smile or blinks. In play each has its own ball (just the head: Xerxes' goatee, Rosalee's horn flower), walk, stand, leap and angel; the horde stays as it is. Their legs items are what they wear: diapers for Stinker, suits for Xerxes, dresses for Rosalee (below).

## Modes

Chosen at the bottom of the title screen (click, or ← / →), remembered between visits. Easy is the default.

- **Best times:** each climb is timed from the start of play to the Firmament's gate. Pauses and shops don't count, and slowing time doesn't slow the clock. The finish screen shows the time and says if it's a new best. The best time for each climber and difficulty is kept in the browser, and the picked climber's are shown beside the difficulty buttons on the title screen. Times from before there were climbers to pick are Stinker's.
- **Easy:** the Firmament's gate has no shields, so one hit opens a leaf; the side drains are covered on every table except the Firmament (a one-way lid you can still pop up through, sloped toward the middle so the ball rolls off it instead of resting there), the ball save lasts 12 s and touching a flipper doesn't end it, and the generated tables come from the easier half of the list.
- **Hard:** side drains open, the 6 s ball save, and the generated tables from the harder half.
- Bot escape rates, flippers only, from `node tools/modes.js`, from the Inferno up:
  - Stinker (light): Easy 51 / 69 / 68 / 34 / 44 / 45 / 30%; Hard 51 / 36 / 22 / 9 / 11 / 9 / 10%.
  - Rosalee (normal): Easy 50 / 68 / 64 / 36 / 37 / 41 / 25%; Hard 50 / 24 / 19 / 11 / 8 / 6 / 5%.
  - Xerxes (heavy): Easy 44 / 67 / 52 / 33 / 27 / 39 / 17%; Hard 44 / 23 / 18 / 10 / 9 / 10 / 3%.
  - The generated tables' seeds (`src/seeds.js`) are sorted easiest first by their escape rate averaged over the three weights (`tools/resort.js`). Before the weights, every climber played like Rosalee: Easy 50 / 70 / 51 / 32 / 43 / 33 / 24%; Hard 50 / 19 / 23 / 10 / 8 / 8 / 5%. (The upper two were 54 / 50% and 16 / 19% before they got doors; the Firmament was 15 / 13% before its golden gate, and 3% in both modes with the gate behind the old targets.)

## Losing
- Drain from any table above the Inferno: fall through the ceiling hatch of the table below and climb it again. No life lost, and no air-jump until a flipper, bumper or slingshot recharges it.
- Drain from table 1: land in the horde and lose a life, to a recorded sound (`assets/sounds/horde.wav`); a drain on a higher table drops you a table to a synth tone. With lives left, you crawl out into the launcher (automatic scene).
- 3 lives. Lose the third and it's game over; restart from the bottom.

## Controls
| Action | Key | Touch |
|---|---|---|
| Left / right flipper | Z / `/` (backup: left / right arrows) | Hold the left / right half of the screen |
| Air-jump left / right | X / `.` | Circle buttons in the bottom left / right corners |
| Launch | Space (hold and release) | Pull down on the launch lane and let go: the pull sets the strength |
| Slow time (with an hourglass item) | Enter | Hourglass button at the bottom middle, shown only while one is worn and ready |
| Pause / mute | P / M | Buttons in the top bar's lower row; tap anywhere to continue |

Keys go by position on the keyboard, not the character they type, so the controls work on any layout. Block browser defaults: Space scrolls the page, `/` opens Firefox quick search. Losing keyboard focus, or the page being hidden (switching apps on a phone), releases every key and pauses.

Touch or keyboard is picked automatically (`src/touch.js`): touch to start with when the browser reports a finger as the main pointer, then whichever the player last used, so the first touch shows the touch controls and the first key press the keyboard ones. Each finger keeps the job it started with until it lifts, up to four at once. On touch, screens that say "Press Space" say "Tap": Tap to start is a button on the title, and the end screen takes a tap anywhere.

## On screen
- One whole table fills a portrait playfield. The camera is fixed and slides up or down between tables.
- Slim HUD: lives, current table, soul crystals, worn items, and a keyboard icon (on touch, pause and sound buttons instead). No written controls on the keyboard: the title screen shows a drawn keyboard with the game's keys marked by icons, and the HUD icon opens the same keyboard over the paused game. On touch the title shows a small picture of the screen with each touch control where it is, and a short key beside it.
- **Look:** occult and mysterious, never cartoonish. Acid purple, crimson and teal on near-black; heavy ink lines, gothic arches, halos, VHS grain.
- **Lettering:** the title and the table names use Grenze Gotisch, a blackletter (SIL Open Font License, bundled through `@fontsource/grenze-gotisch`). FLIPPER is dark cracked lava backlit by an amber glow, its cracks slowly breathing; ASCENT is polished gold with twinkling glints. Each table's name has its own colour from the mood board: molten orange (the Inferno), burning-rose crimson (the tables below Mortal Realm), the cape's lit purple (Mortal Realm), pale starlight (the tables above it) and halo gold (the Firmament).
- **Readability rule:** backdrops stay dim, anything you can hit is bright. Never lose the ball.
- **Art:** recolored public-domain Doré *Divine Comedy* engravings or generated art for backdrops; table parts are glowing shapes drawn in code. The demon, horde and angel are drawn in code for now; pixel-art animations may replace them later.
- **Sound:** a handful of synth effects, a recorded horde sound, and music by zone. "Haunting Memories" (Marion H Moore, licensed from AudioHero; see [CREDITS.md](CREDITS.md)) loops on the title screen and the three Inferno tables, carrying straight from one to the other. Each pass fades in and out over 1.5 s and the next starts as it fades, so the seam is a crossfade. "One Side or the Other" (Alexander Elijah France, from *Urban Chillin*, licensed from AudioHero) loops the same way on Mortal Realm and the two tables above it. Crossing between the zones, up or down, fades one track out over a second as the other fades in. "Below Zero" (Leon Ayers, licensed from AudioHero) loops on the Firmament, and carries on through the angel ending and the last shop. The mute key silences music too. Click the climber in the title circle and it laughs in its own voice (`assets/sounds/laugh-<id>.wav`).
- **Effects:**
  - **Air:** heat haze wavers over the screen and embers drift up on the Inferno and the two tables above it. Mortal Realm has a little of both plus pale dust motes, and the tables above it have only the dust.
  - **Ball:** it stretches along its path when fast and flattens for a moment on impact, with fading after-images behind it that turn blue-grey once the jump is spent.
  - **Hits:** bumpers, slingshots, drop targets and flipper hits throw sparks. Bumpers, slingshots, targets and hard flipper hits also freeze the action for 30–60 ms. Only being caught by the horde shakes the screen.
  - **Reduce effects:** a box at the top right of the title screen (click or F), remembered between visits. It turns off the haze, shake, freeze and after-images, and thins the sparks and embers.

## Plan
1. **Day 1:** port the ball, flippers and launcher from Flipper Frenzy into a grey box; add the air-jump and top platform and make them feel good.
2. **Day 2:** table 1 complete, with horde, lives and game over.
3. **Day 3:** tables 2 and 3, climbing and falling between them, win screen. **Playable start to finish.** Done, plus 4 generated tables in between.
4. **Day 4:** art, sound, test build on itch.io. Then stretch goals.
5. **Day 5:** stretch goals until midday, then only tuning, bug fixes and release.

## Stretch goals (in order, only once the game is playable start to finish)
Finish one before starting the next. The game must be shippable after each.

1. **Bats** on tables 2 and 3: fixed flight paths, no AI. A hit knocks you out of the air and cancels your jump.
2. **Locked exits:** hit a set of targets to open the top platform. Done in spirit: Mortal Realm's door and the Firmament's drop targets and golden gate.
3. **Pick-ups:** done. One soul crystal per table, placed at random at least one ball width from walls and obstacles, once per run, counted on the HUD. The horde eats every crystal you carry when it catches you.
4. **Power-ups:** done, as worn items (below).
5. **Missions:** one per table, built on the locked-exit targets.
6. **Shop:** done. A screen on the way up out of the Inferno and out of Mortal Realm (below).
7. **Multiball:** one table only. Extra balls vanish when drained; only the last ball can fall or climb.

## Shops and items
- **Shops:** The Brimstone Bazaar after the Inferno (every item costs 1 crystal) and The Pale Pawnshop after Mortal Realm (1–3 crystals). 3 items each, chosen at the start of the run and the same on every visit. A card you bought stays, faded under SOLD OUT; one you're wearing shows OWNED; neither can be bought. A shop with nothing left you could buy is skipped. You stop on the way up; a fall skips the shop, and you can stop again on the next climb past it.
- **Slots:** head and legs. Buying for a full slot replaces what's there, and the shop asks first.
- **Items** (placeholders, to be refined):

| Item | Slot | Cost | Effect |
|---|---|---|---|
| Cracked Halo | Head | 1 | Saves one drain, then shatters |
| Gilded Halo | Head | 3 | Saves one drain on every table you enter, even after a fall |
| Spare Horns | Head | 2 | The horde takes these instead of a life |
| Springheel Diaper / Suit / Dress | Legs | 1 | Two air-jumps between touches |
| Hourglass Diaper / Suit / Dress | Legs | 1 | Enter slows time for 3 s, once |
| Timeless Diaper / Suit / Dress | Legs | 3 | Enter slows time for 3 s, once on every table you enter |

- Legs items are named and drawn for the climber: a diaper for Stinker, a suit for Xerxes, a dress for Rosalee, in the shop, the HUD, the replace-item reminder and the title's cast-down note. Same items underneath: one cast down by Xerxes reaches Rosalee as the dress.

- A saved drain pops you back up where you entered that table (back into the launcher in the Inferno).
- **Worn items show on the climber.** Its diaper, suit or dress is purple when no legs item is worn, gold with the Springheel item and the hourglass blue with the Hourglass or Timeless one. A head item sits on its head: the Cracked Halo (about a third broken away), the Gilded Halo, or Spare Horns (a second pair). The title screen's climber wears the item cast down for the next climber.
- **The Brink of Heaven:** after the Firmament, if you have crystals left, a last shop offers one item at each price (1, 2 and 3). Cast one down into the Inferno and the next climber starts wearing it; the title screen says which. It's kept in the browser until the next run takes it. With no crystals left, the win screen shows instead. Either way the run ends on the title screen.

## Out of scope
Generated tables beyond the 4 in a run, free ground movement, enemy AI, a rising horde, scrolling camera, score and leaderboards, story scenes, bosses, mobile, gamepad, key remapping, original soundtrack. See [LATER.md](LATER.md).
