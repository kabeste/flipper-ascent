# Flipper Ascent: Game Spec

**Pitch:** You're a demon curled into a ball, pinballing your way up out of Hell toward Heaven, with a demon horde waiting below to drag you back.

**Jam:** 5 days, solo dev plus Claude. **Platform:** browser (itch.io), keyboard. **Tech:** Phaser 4 + Vite, reusing the custom ball physics from Flipper Frenzy (`C:\GameDev\Pinball`).

## Core loop (every few seconds)
Flip, aim for the platform at the top of the table, air-jump to correct the shot or save yourself, repeat.

- **Air-jump:** the demon uncurls, leaps left or right, and curls back up. One jump per airtime, recharged by touching a flipper or bumper.
- **Top platform:** land on it and a short automatic scene plays: uncurl, walk into the launcher, fire into the next table. The player does not control the walk.
- **Arriving:** you pop up the side drain on the same side you left the table below. For 6 seconds after arriving, until you touch a flipper, a drain sends you back up the drain once (ball save).

## Goal
Climb 7 stacked tables: **Hell → 2 generated → Purgatory → 2 generated → Heaven's Gate**. Get through the gate at the top of the last one: the demon gets a halo and wings, turns light blue, floats away, and you win.

## Tables
- **Hell** (hand-made): launch lane on the right, 3 bumpers, exit platform on the right. Teaches the air-jump.
- **Purgatory** (hand-made): side drains and a centre drain, exit on the left behind a door that opens when hit and shuts again after 60 s.
- **Heaven's Gate** (hand-made): side and centre drains, 3 bumpers, the gate in the middle walled in by two columns of two drop targets. One target down lets the ball in; a jump needs both in a column down. Targets reset after 30 s.
- **Generated tables:** a new set every run, built from a seed. Side and centre drains, an exit platform on the left or right, up to 3 bumpers and sometimes one bank of 4 drop targets; about 1 in 20 has no obstacles. Everything keeps at least 2 ball widths from everything else. Only seeds the simulated players found fair ship (`tools/vet.js` writes `src/seeds.js`): 20–45% of bot balls escape the two below Purgatory, 10–20% the two above it.
- **Difficulty:** beaten on the first try in playtesting. Fine for a jam game; harder seed bands are the first lever if it needs more bite.

## Losing
- Drain from any table above Hell: fall through the ceiling hatch of the table below and climb it again. No life lost, and no air-jump until a flipper, bumper or slingshot recharges it.
- Drain from table 1: land in the horde and lose a life. With lives left, you crawl out into the launcher (automatic scene).
- 3 lives. Lose the third and it's game over; restart from the bottom.

## Controls
| Action | Key |
|---|---|
| Left / right flipper | Z / `/` (backup: left / right arrows) |
| Air-jump left / right | X / `.` |
| Launch | Space (hold and release) |
| Pause / mute | P / M |

Keys go by position on the keyboard, not the character they type, so the controls work on any layout. Block browser defaults: Space scrolls the page, `/` opens Firefox quick search. Losing keyboard focus releases every key and pauses.

## On screen
- One whole table fills a portrait playfield. The camera is fixed and slides up or down between tables.
- Slim HUD: lives, current table, and a keyboard icon. No written controls anywhere: the icon (also on the title screen) opens a drawn keyboard with the game's keys marked by icons, and pauses the game underneath.
- **Look:** occult and mysterious, never cartoonish. Acid purple, crimson and teal on near-black; heavy ink lines, gothic arches, halos, VHS grain.
- **Readability rule:** backdrops stay dim, anything you can hit is bright. Never lose the ball.
- **Art:** recolored public-domain Doré *Divine Comedy* engravings or generated art for backdrops; table parts are glowing shapes drawn in code. The demon, horde and angel are drawn in code for now; pixel-art animations may replace them later.
- **Sound:** one licensed loop and a handful of effects.

## Plan
1. **Day 1:** port the ball, flippers and launcher from Flipper Frenzy into a grey box; add the air-jump and top platform and make them feel good.
2. **Day 2:** table 1 complete, with horde, lives and game over.
3. **Day 3:** tables 2 and 3, climbing and falling between them, win screen. **Playable start to finish.** Done, plus 4 generated tables in between.
4. **Day 4:** art, sound, test build on itch.io. Then stretch goals.
5. **Day 5:** stretch goals until midday, then only tuning, bug fixes and release.

## Stretch goals (in order, only once the game is playable start to finish)
Finish one before starting the next. The game must be shippable after each.

1. **Bats** on tables 2 and 3: fixed flight paths, no AI. A hit knocks you out of the air and cancels your jump.
2. **Locked exits:** hit a set of targets to open the top platform. Done in spirit: Purgatory's door and Heaven's Gate's drop targets.
3. **Pick-ups:** collectable souls, counted on the HUD.
4. **Power-ups:** two at most, such as an extra air-jump or a drain shield.
5. **Missions:** one per table, built on the locked-exit targets.
6. **Shop:** one screen between tables; spend souls on the existing power-ups.
7. **Multiball:** one table only. Extra balls vanish when drained; only the last ball can fall or climb.

## Out of scope
Generated tables beyond the 4 in a run, free ground movement, enemy AI, a rising horde, scrolling camera, score and leaderboards, story scenes, bosses, mobile, gamepad, key remapping, original soundtrack. See [LATER.md](LATER.md).
