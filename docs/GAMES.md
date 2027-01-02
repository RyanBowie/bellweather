# The games

Every chapter has at least one game in it. They are part of the story now, and each can be played again from its page in the storybook, or from a link, without moving the story's bookmark. Each gives up to three stars. Nobody gets stuck: miss badly and Ember helps, or the story goes on.

| Chapter | Game | What you do | Three stars |
| --- | --- | --- | --- |
| 1 | [Pounce](https://ryanbow230.com/bellweather/play/?try=pounce) | Press Space as the hand enters the mint arc, and leap for each light. | No misses |
| 1 | [The Rain Gate](https://ryanbow230.com/bellweather/play/?try=gate) | Find three clues, enter the numbers, then turn the linked dials. E asks Ember. | No slips |
| 2 | [Market Run](https://ryanbow230.com/bellweather/play/?try=chase) | A/D change lanes, Space jumps, S slides. Two knocks close together and the cats have you. | Never caught |
| 2 | [The Fish Bells](https://ryanbow230.com/bellweather/play/?try=bells) | Listen, then ring the three bells in the same order with 1, 2 and 3. | No wrong fish |
| 3 | [Two Captains](https://ryanbow230.com/bellweather/play/?try=boat) | A/D lean the boat through 73 lights. S gets down for willows, washing, a low bridge and paper ropes. Lights fill Ember up; when he is full, Space lets him pull. | 85% of the lights and no more than one bump |
| 4 | [Big Shadows](https://ryanbow230.com/bellweather/play/?try=shadows) | Move Ember with the mouse, W A S D, a stick or a finger. The monster on the rock changes shape until you can see what is really making it. | No nudges |
| 4 | [Don't Wake the Dark](https://ryanbow230.com/bellweather/play/?try=dark) | W, A and D creep through the cave. S gets down over Ember's light when the eyes open. Keep out of the lights that wander. At the end, Space lets him shine. | 20 of the 23 gold, and seen no more than once |
| 5 | [The Painted Wall](https://ryanbow230.com/bellweather/play/?try=steam) | Ember flies wherever you look and clears the steam. Find five things in the painting. | No nudges |
| 6 | [Into the Wind](https://ryanbow230.com/bellweather/play/?try=wind) | Hold S (or C) through each gust so the wind goes over Ember. | All five gusts |
| 7 | [Somebody's In](https://ryanbow230.com/bellweather/play/?try=knocks) | Knock back in the same rhythm. Any speed, but long gaps have to be long. | No slips |

Smaller things, with no stars: the four lamps in the bathhouse, the buried gold and the lanterns up the ridge in the peaks, and the last lantern in the epilogue.

On a gamepad B gets down. On a touch screen, letting go gets down during a gust. In the boat, drag left or right to lean and use the two buttons for Ember and Down. **Still camera** slows the timing wheel and keeps the gentler chase.

## Where they sit in the story

- **Market Run** comes after the alley cats say supper has come to them. Bramble runs, runs out of street, and turns round. Then she puffs up.
- **Into the Wind** happens before Ember falls. The long talk on the last climb is left alone: the ridge lanterns are optional and have no timer.
- **The Painted Wall** comes between the lamps and Mabel's story about the painting.
- None of the new games has new spoken lines.

The run is a 216-metre approach to the paper fish stall. The 23 rows of obstacles are divided into thirds with checkpoints at 72 and 144 metres. Bramble accelerates from about 5 m/s to 10.5 m/s at the last basket, then slows to land by the stall. Retries return to the pace of the last checkpoint. Its street is only built when the market is entered from the start, and it is drawn once behind the title card (`market.warm`), because its shader takes several seconds to prepare the first time.

### Cart route

Follow the mint rails for the elevated path. A missed lip counts as a hit and Bramble scrambles up. Run off the end or change to a lower lane to drop back down. A street-level line remains open through the whole course.

| Distance | What to try |
| --- | --- |
| 23–46 m | Take the left cart, then jump the gap onto the next one. The right lane stays at street level. |
| 81–101 m | Jump onto the middle cart and spring up to the second tier. Clear the fruit basket on top. The street route stays left. |
| 114–125 m | Take the right cart over the banner section or slide underneath in the other lanes. |
| 153–187 m | Jump onto the right cart. When the middle cart draws level, switch across without jumping. Jump the gap and run down to the last set of obstacles. |

### Rain Gate

The gate stays in a single courtyard. The two high tags and the buried tag each carry a symbol, number and arrow. The arrows appear when the number lock releases. The dials follow the lock’s symbol order. A correctly aligned dial glows mint. The hint recalculates after every turn so the player can experiment without losing clues.

### Two Captains

The boat sails out of the old canal and on for another 370 metres: a drowned lantern town, a quiet stretch of paper lamps that have gone out (touch them with the boat), an avenue of seven red gates that light as she goes through, and the lotus water. She goes about 4.3 m/s, 5 after the lamps and 7.6 while Ember pulls. S never slows her. The lamps are followed by the long talk, seen through Bramble's eyes as before. She keeps gliding for all of it: `QUIET` in `course.js` is the length of canal set aside (the talk takes about two and a half minutes), and skipping lines makes her pick up speed.

`course.js` holds the whole course and how the boat handles, with no graphics in it, and the tests sail it from end to end at three frame rates. `long-canal.js` builds the scenery. The engine only keeps lamplight and waves for an area about seventy metres long, so `stretch` changes the shaders to repeat both: lamps stand every 24 metres to match a strip of real lights placed far to the east. Put new lamps on that spacing (`LAMPS`) or they will not light anything. The scenery only shows while she is sailing, and it is drawn once behind the title card.

### Big Shadows

It replaced a stone that had to be pushed off the gold. Beside the pool, Ember shines on a small thing and something enormous stands up on the rock. There are three: a frog behind a leaf with a face eaten out of it, a snail with nettles for jaws, and Bramble herself.

Nothing draws a shadow. `shadows.js` photographs whatever is between Ember and the rock from where he is, and `shown` in `engine/real.py` cuts that picture out of his light, so moving him really moves it. What makes the monster stands close to the light and the animal stands further off: a small move sends the first sliding right off the rock and hardly shifts the second. That is the whole puzzle, and the numbers for it are in `ROUNDS`.

He hums higher the nearer he is. After seventeen seconds with nothing found he drifts part of the way himself, and the third time he goes all the way, so nobody is stuck. Anything to go in the light needs `cast`. The frog and the snail are carved by `tools/world/carve.mjs creatures`. Ember has nine short lines, in `SAYS`. They are subtitles with his small sounds until they are recorded.

### Don't Wake the Dark

The way through under the fallen tree is now a cave seventy metres long. It is on the woods' own map, far to the east (`cave.js`); past `FAR` a distance along the path means a distance into the cave. Bramble shuts her eyes, and when she opens them she is in it.

1. **The first arch.** Two great eyes, and a prompt each time. Standing still is nearly good enough here.
2. **The second arch.** Shorter gaps, and sometimes they only stir. Standing still is not enough any more.
3. **The wandering lights.** Three smaller pairs on the walls, each with a light that crosses the floor.
4. **The last chamber.** Nothing moves, then hundreds of eyes open at once. There is nowhere to hide, so Ember shines, and they are moths. The eyes were painted on their wings. Some of them follow you out into the clearing.

Behind a root or a boulder nobody can see you, moving or not. Being seen puts her back at the last arch; after the second time in the same part she starts again from nearly where she was, and the eyes are slower, so nobody is stuck. The eyes light the cave up a little when they open, which is the best time to see where to go next. `hush-rules.js` is the whole game with no graphics in it, and the tests play it as a careful player, a hasty one and one who only stands still. `moths.js` draws the eyes, the moths and what they are looking at.

## The view and the display

Games are played from behind Bramble; conversations are seen through her eyes. `g.follow3({ back, up, ahead, side, fov })` in `first.js` steps out of her head without changing how she moves or looks, and `g.unfollow()` goes back in. Both glide. `play.js` is for games with a camera and controls of their own.

`hud.js` draws the display that every game shares (the lantern that fills, the stars to reach for, the map, Ember's light, one-word calls and the ring that says get down) and `game-ui.css` styles it. `tally` in `score.js` is the small version for first person.

## Implementation

- `game/src/quests/score.js` lists every game with its chapter, its checkpoint and its name. `main.js` starts a replay from that list when the address has `?try=`. A replay reads the player's preferences and never writes to the story save; the best stars are kept separately under `bellweather.best`.
- `game/src/quests/play.js` switches the camera, shows the whole cat, takes input and releases control on exit. Each activity returns to the surrounding chapter. `timing.js` uses simulation time for both the indicator and the success test.
- `two-captains.js` with `course.js` (canal), `hush.js` with `hush-rules.js` (the cave in the woods), `steam.js` (bathhouse), `into-the-wind.js` (the storm, and the ridge lanterns) and `knocks.js` (the summit) each keep their rules in small exported functions, tested in `tools/cat/games.test.mjs`.
- `pounce.js`, `gate.js`, `chase.js` and `bells.js` hold the playable sequences. `market-run.js` defines the cart spans and heights for the geometry, landing checks and Ember’s flight. `run-street.js` builds the road and recycles the stalls. `market-trim.js` adds planks, brass fittings, timber grain and a wave print to the props along the chase. The chase raises the first five overhead lantern strings for camera clearance. The bells use the existing chime sounds and the gate reuses Bramble’s spoken “Ember?”.
- Run `node --test tools/cat/*.test.mjs` and `npm run build` from the repository root. Test missed timing, the wrong lock order, hints after extra turns, capture after each checkpoint, a repeated bell pattern and the transition back to first person. Open the unmodified story URL to check that its saved position is unchanged.

## Firefly Lane

The first flight beyond the gate also uses the new framing in the ordinary story. Bramble follows Ember up and then looks down as she returns. Her reflection comes from the same wet paving that reflects the shops. Check both “My fin’s gone wrong” and “It’s quite dark” at the end of Chapter One.
