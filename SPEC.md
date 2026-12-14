# Flipper Ascent: Game Spec

**Pitch:** You're a demon curled into a ball, pinballing your way up out of Hell toward Heaven, with a demon horde waiting below to drag you back.

**Jam:** 5 days, solo dev plus Claude. **Platform:** browser (itch.io), keyboard. **Tech:** Phaser 4 + Vite, reusing the custom ball physics from Flipper Frenzy (`C:\GameDev\Pinball`).

## Core loop (every few seconds)
Flip, aim for the platform at the top of the table, air-jump to correct the shot or save yourself, repeat.

- **Air-jump:** the demon uncurls, leaps left or right, and curls back up. One jump per airtime, recharged by touching a flipper or bumper.
- **Top platform:** land on it and a short automatic scene plays: uncurl, walk into the launcher, fire into the next table. The player does not control the walk.

## Goal
Climb 3 stacked tables: **Hell → Purgatory → Heaven's Gate**. Reach the platform at the top of the third to enter Heaven and win.

## Losing
- Drain from table 2 or 3: fall to the table below and climb it again. No life lost.
- Drain from table 1: land in the horde and lose a life. With lives left, you crawl out into the launcher (automatic scene).
- 3 lives. Lose the third and it's game over; restart from the bottom.

## Controls
| Action | Key |
|---|---|
| Left / right flipper | Z / `/` (backup: left / right arrows) |
| Air-jump left / right | X / `.` |
| Launch | Space (hold and release) |

Block browser defaults: Space scrolls the page, `/` opens Firefox quick search.

## On screen
- One whole table fills a portrait playfield. The camera is fixed and slides up or down between tables.
- Slim HUD: lives and current table.
- **Look:** occult and mysterious, never cartoonish. Acid purple, crimson and teal on near-black; heavy ink lines, gothic arches, halos, VHS grain.
- **Readability rule:** backdrops stay dim, anything you can hit is bright. Never lose the ball.
- **Art:** recolored public-domain Doré *Divine Comedy* engravings or generated art for backdrops; table parts are glowing shapes drawn in code. Custom sprites: demon (ball, jump, walk), horde, bat.
- **Sound:** one licensed loop and a handful of effects.

## Plan
1. **Day 1:** port the ball, flippers and launcher from Flipper Frenzy into a grey box; add the air-jump and top platform and make them feel good.
2. **Day 2:** table 1 complete, with horde, lives and game over.
3. **Day 3:** tables 2 and 3, climbing and falling between them, win screen. **Playable start to finish.**
4. **Day 4:** art, sound, test build on itch.io. Then stretch goals.
5. **Day 5:** stretch goals until midday, then only tuning, bug fixes and release.

## Stretch goals (in order, only once the game is playable start to finish)
Finish one before starting the next. The game must be shippable after each.

1. **Bats** on tables 2 and 3: fixed flight paths, no AI. A hit knocks you out of the air and cancels your jump.
2. **Locked exits:** hit a set of targets to open the top platform.
3. **Pick-ups:** collectable souls, counted on the HUD.
4. **Power-ups:** two at most, such as an extra air-jump or a drain shield.
5. **Missions:** one per table, built on the locked-exit targets.
6. **Shop:** one screen between tables; spend souls on the existing power-ups.
7. **Multiball:** one table only. Extra balls vanish when drained; only the last ball can fall or climb.

## Out of scope
More levels or tables, free ground movement, enemy AI, a rising horde, scrolling camera, score and leaderboards, story scenes, bosses, mobile, gamepad, key remapping, original soundtrack. See [LATER.md](LATER.md).
