# Project notes

Every session working on The Golden Trail reads this first and updates it before it finishes. It replaces carrying prompts from one session to another by hand.

This repository is public. Keep names, emails, account details, private file paths and prices out of this file.

## How to use it

1. Run `git fetch`, read any new commits, then read this page.
2. Find your workstream below. Touch only its files. If you need somebody else's, leave a line under **Handoff**.
3. Before you finish, update your workstream's state and add a dated line under **Handoff**. Keep it short: what changed, what is next, what to watch for.
4. Delete handoff lines once they are dealt with. Git keeps the history.

## Decisions that hold

- **Bramble and Ember keep their current designs**, and so do the other cats. Bramble is she, Ember is he.
- **The world is realistic, the cats are not.** Chosen on 2027-01-01 after seeing both looks in Firefly Lane. Every chapter now has it on the branch `claude/realistic-look-6f5b18`. The anime world is kept behind `?look=anime`.
- **The story is fixed** ([SCRIPT.md](SCRIPT.md)). Ask before changing dialogue or story beats.
- Dialogue says exactly what it means. Subtitles only, no boxes. New lines are shown and agreed before they are recorded.
- Talking scenes are seen through Bramble's eyes. Games may go out to third person, with a rich, animated display.
- Arcade games last about 75 to 90 seconds. `S` ducks.
- Sound stays quiet. No constant meowing.
- Ember moves about; he does not stare straight at the player.
- The ribbon stays whole until Bramble cuts it in Film 5.
- Never put flat, code-drawn art beside paintings.
- Anything that spends money needs an agreed plan and price first.
- Finished work goes straight to `main`, which is the live site. Experiments stay on their own branch until they are chosen.

## Workstreams

| Workstream | State | Files |
| --- | --- | --- |
| **Parent** | Holds the overall picture, starts the others, and joins their work together | `docs/NOTES.md`, `README.md` |
| **Opening film** | New middle being animated: Ember goes too fast, gets lost in cloud, spirals and lands in the light. To be shown before it goes in | `game/public/films/F1.mp4`, `fall` in `game/src/film.js` |
| **Realistic look** | Chosen. All eight chapters and the games' own places are done on the branch `claude/realistic-look-6f5b18`, where it is what the game opens with. The live game is still anime until the branch is merged | `engine/real.py`, `game/src/greenery.js`, the look switch in `game/src/main.js`, the `E.real` and `REAL` parts of `foliage.js`, `water.js`, `snow.js`, `winter.js`, `trail.js`, `ember.js` and the chapter maps; `dressing.js`, `capybara.js`, `carve.js`, `flow.js`, `fluid.js`, `tools/world`, `game/public/skins`, `game/public/carved.bin` |
| **Games** | All live. The newest ones still need a real person to play them | `game/src/quests/`, [GAMES.md](GAMES.md) |
| **Cats** | Complete | [FIRST-LIGHT.md](FIRST-LIGHT.md), `engine/soft.py` |

## Realistic look: what is known

- The world was realistic before the anime look (`dea5474`, then `470ac7d`). Both are still in the engine: `engine/realism.py` underneath, `engine/anime.py` on top.
- In a dev page, `game.view.u.anime.value = 0` turns the anime treatment off for the world. The cats and Ember stay as they are, because the cats are built from `Bellweather.look`, which still says `anime`. That alone makes the lane darker and calmer.
- The noisy feeling comes mostly from the anime wet ground: reflections break into hard bright and dark blotches. Strong colour everywhere and bright shadows make it worse.
- Real alleys at night in the rain: most of the picture is deep shadow, with a few warm lamps. Blacks are black. Stone paving has clear joints, and each lamp becomes one long soft streak on it. Wood is dark and matt. Only the lamps have strong colour.
- Turning anime off was not enough: the rounded bushes, flat leaves, glossy pots, blue glow and painted ground were still drawn. The realistic look has its own shading and its own plants instead.
- **How it works.** `E.real` is set in `main.js` unless the address says `look=anime` or `look=painted`. It adds a `REAL` define to the world's shaders before they are compiled, and `greenery.js` grows the plants in place of `foliage.js`. `E.look` still says `anime`, so the cats and Ember are built exactly as before, and the last colour step is the same one. With the `REAL` parts taken out, the engine's shaders are the same as before.
- **The hour and the weather** live in three functions in `engine/real.py`: `skylight` (what comes from above and below), `sunlight` (sun or moon) and `weather` (the colour of the air and how thick it is). They read `festival` (night), `dawn`, `white` (storm), `mist`, `wild` (the woods), `warm` (the bathhouse) and `risen` (is the sun up). To make a place lighter or darker, change it there and everything follows, the cats' fog included.
- **The drawn helpers hand over by themselves.** `makeGrass`, `makeLeaves` and `regrow` in `foliage.js`, and everything in `water.js`, `snow.js` and `winter.js`, pick the realistic version when `E.real` is set, so a map or a game that uses them needs nothing. A new shader in a game should add `defines: E.real ? { REAL: 1 } : {}` and finish with `air(c,P)`.
- **Every material wears a photograph.** `tools/world/skins.py` packs 24 CC0 scans from polyhaven.com into `game/public/skins` (15 MB). Each is stored as how it differs from its own average colour, so the paint and light a map chooses still decide how it looks, and the photo adds grain, stains and relief. In `real.py` a material only says which photo and how it is laid; the photos are read in one place below that. Reading them in each branch instead made a first load take over a minute.
- To rebuild the sheets, download the originals named in that file and run it. They are not kept in the repository.
- A shader that includes `E.common` must not name a function `soft`, `look`, `lie`, `around`, `piece`, `both`, `unpack`, `air`, `snowy` or `through`. It only fails when that thing first comes into view.
- `dressing.js` holds rocks, shingle and stall clutter. It has its own dice, so adding to it never moves anything else in a map.
- `bedOf` in `engine.js` gives still water a bed, so its edges go clear.
- **Water moves.** `fluid.js` works out a current that goes round things and waves that come back off walls, on a 19 m square that follows the player. It runs on a thread of its own (`fluid-worker.js`). `flow.js` tells it what stands in the water, carries the petals and leaves, and passes the answer to the water's shader (`SEA` in `real.py`). A chapter calls `makeFlow` with `solid`, `base` and `pours`; the canal, the woods and the hot springs do.
- Past the old canal, `sleeping-canal.js` lists what stands in the water by hand, from `course.js` and `long-canal.js`. Move something there and that list has to move too.
- A test that steps the game in a loop gets no answers from the thread. Set `window.__flowHere = 1` before the page loads and the sums run in place.
- **The boat has weight.** `crew.js` rocks it on springs and keeps the cats balancing over planted feet (`lead.sway` and `lead.nod`, added to the skeleton in `engine/pose.py`). `brush.js` pushes hanging willow aside and lets it swing back. `sleeping-canal.js` runs both, in `crew`.
- `long-canal.js` plants a pot or bush once on a piece it sets down many times. `replanted` in `sleeping-canal.js` plants it again at each place; before that they all hung in mid-canal.
- **Ember can throw real shadows.** `shadows.js` and `shown` in `real.py`; see Big Shadows in [GAMES.md](GAMES.md). The light only reaches shaders that ask for `shown`: the world, its reflection, leaves, falling water and mist.
- A surface point's fifth number is the wind. Below nothing, the thing sways, stone included.
- **The stone cats are carved.** `node tools/world/carve.mjs` writes `game/public/carved.bin` in about half a minute: three fine ones, and two lighter for the row beside the long canal. Run it after changing their shape.
- Anything painted nearly white and slightly blue is shaded as snow. Keep that paint for snow.
- Beyond z = 40 and z = -32 a map has no stored lamplight. The long market street is lit by rule (`stalls` in `real.py`).
- A map that keeps its street at its own height sets `E.flat` each frame, or its reflections lie at the wrong level.
- In real photographs: moonlight has almost no colour; stalls are small bright caves with black between them; frozen falls are milky over brown rock; snow in shade is blue, and takes the colour of any lamp; cloud seen from above is soft, with one warm band at the edge of the sky.
- Wet paving is jointed stone, each stone slightly tilted. The street's mirror keeps smaller copies of itself, and each stone reads nine of them along the line of sight: that makes the long broken streak, and is why it does not sparkle.
- Games and story scenes work unchanged. The turquoise markers, the dials, the chapter cards and the painted films still look drawn.

## Handoff

- 2027-01-01, parent: notes started. The realistic look gets its own session and branch.
- 2027-01-01, realistic look: chosen, and carried through every chapter and game on `claude/realistic-look-6f5b18`. To see it, check out the branch, then `npm ci`, `npm run engine` and `npx vite game --port 5230 --strictPort --host 127.0.0.1`, and open `/?dev=1&at=1` (`at` runs from 0 to 23; add `&look=anime` for the old one). Next: merge it to `main` and rebuild `play/` when the user says so. The films and chapter cards are the last painted things.
- 2027-01-01, parent: film clips are rendering on the same graphics card as the game, so frame rates measured at the same time read low.
- 2027-01-02, realistic look: the user asked here for the rock-pushing game in the woods to go. `quests/big-shadows.js` takes its place on this branch, and `blocked-trail.js` is gone. The ten spoken lines that went with the stone are no longer used. No other game was changed. Nine new lines for Ember in it were shown and agreed the same day. They are in [SCRIPT.md](SCRIPT.md) and on the screen, and not recorded: that costs money, so show a price first.
