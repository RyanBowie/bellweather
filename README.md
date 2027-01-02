# Bellweather: The Golden Trail

A walking storybook about a small cat and a lost baby skyfish.

> An independent community project. The original town, cats and engine were built with GitHub Copilot and GPT-6.3 Astra. The story version was built with Claude Code. Shared under the MIT licence, as is, without warranty. Not a Microsoft product or supported by Microsoft.

**First Light cats — complete.** GPT-6.3 created the in-game cat designs. Opus 5.6 built The Golden Trail around them. The full cast now uses First Light by default. [Cat handoff for Claude, source and reference views](docs/FIRST-LIGHT.md) · [Cast gallery](docs/first-light/cast.jpg)

![Bramble and Ember on the bridge](game/public/panels/F2-04.webp)

Ember has fallen out of the sky and landed in a street full of cats, and he is very frightened of cats. Be the one who walks him home along the golden trail his family left behind. You are Bramble: hold **W** and follow the path. There is no score to chase. Painted story scenes join one chapter to the next, and every chapter has its own map.

**The whole story is playable, from the fall to the way home.** The script is in [docs/SCRIPT.md](docs/SCRIPT.md).

| Chapter | Map | State |
| --- | --- | --- |
| 1. Firefly Lane | Rainy lantern-lit street | Playable |
| 2. Lantern Market | Crowded, steaming night market | Playable |
| 3. Sleeping Canal | Still teal water in the mist, by boat | Playable |
| 4. Whispering Woods | Moonlit forest, a waterfall and a row of stone cats | Playable |
| 5. Mountain Bathhouse | Steam, cedar and gold light | Playable |
| 6. Silent Peaks | Deep snow, a white-out, dawn above the clouds | Playable |
| 7. Above the Clouds | The last hour before sunrise, a red gate and hundreds of skyfish | Playable |
| Epilogue. One Year Later | Firefly Lane again, on a dry autumn night | Playable |

## The games

Every chapter has a game or two in it, worth up to three stars, and each can be played again from the storybook: [Pounce](https://ryanbow230.com/bellweather/play/?try=pounce) · [Rain Gate](https://ryanbow230.com/bellweather/play/?try=gate) · [Market Run](https://ryanbow230.com/bellweather/play/?try=chase) · [Fish Bells](https://ryanbow230.com/bellweather/play/?try=bells) · [Two Captains](https://ryanbow230.com/bellweather/play/?try=boat) · [Big Shadows](https://ryanbow230.com/bellweather/play/?try=shadows) · [Don’t Wake the Dark](https://ryanbow230.com/bellweather/play/?try=dark) · [The Painted Wall](https://ryanbow230.com/bellweather/play/?try=steam) · [Into the Wind](https://ryanbow230.com/bellweather/play/?try=wind) · [Somebody's In](https://ryanbow230.com/bellweather/play/?try=knocks). See [how they work and where they sit in the story](docs/GAMES.md).

## Controls

| | Keyboard and mouse | Touch | Gamepad |
| --- | --- | --- | --- |
| Walk, step back | W, S or the arrow keys | Hold the screen | Left stick |
| Look around | Drag | Drag | Right stick |
| Call Ember | E | Tap Call Ember | Y |
| Investigate a market clue or visit a stall | F or click the prompt | Tap the prompt | A |
| Try a ribbon | A/D or ←/→, then F | Tap a colour | Left stick, then A |
| Storybook and settings | M or Esc | Book button | Start |

## Run it

```
npm install
npm run dev
```

Then open http://127.0.0.1:5210. `npm run build` writes the finished game to `play/`, which the website serves. Both need Python 3 to unpack the engine.

## How it fits together

- `engine/bellweather.html` is the last roaming release, unchanged. `engine/extract.py` takes its renderer, town, baked light, cats and sounds, and leaves out the old menus and quests.
- `engine/realism.py` holds the realism patches: hair lit strand by strand, lamplight with a direction, surface roughness, deeper contact shadow and a calmer grade.
- `engine/anime.py` is the look the game wears: flat coats in two tones with a drawn line, simplified painted scenery, tall clouds and soft glow. `engine/painted.py` holds the bigger eyes it builds on, and an earlier gouache look (`?look=painted`). `?dev=1&time=day` shows any map by daylight.
- `engine/real.py` is the realistic world the cats walk through: lamplight on wet stone, moonlight, daylight on snow, mist, steam and still water. `game/src/greenery.js` grows its grass, leaves and ferns, `game/src/dressing.js` makes its rocks and clutter, `game/src/capybara.js` its capybara, and `game/src/flow.js` its moving water. `tools/world/carve.mjs` carves the stone cats. Add `?look=anime` to the address for the anime world it replaced.
- `game/src/foliage.js` grows the greenery: `makeGrass` blade by blade, `makeLeaves` for crowns, bushes and blossom. `regrow` replaces every tree and bush the original kit planted, and `seams` finds the foot of walls for wild grass. All four maps use it.
- Light rays walk the sun's shadow map, which the leaves are drawn into, so every beam comes through a real gap. `engine/pose.py` adds the sitting pose.
- `tools/cat/` makes the cats. `rest.mjs` exports the original rest shapes, `sculpt.py` reshapes and grooms them in Blender, and the result is `game/public/cat.bin`. Every cat shares the sculpt; each keeps its own markings.
- `tools/world/textures.py` makes the surfaces in `game/public/surfaces/` (wood, plaster, stone, tile, bark, moss, cloth, metal).
- `game/src/engine.js` starts that engine and adds Ember.
- `game/src/chapters/` holds one file per chapter: its map, camera and scenes.
- `game/src/film.js` plays the painted scenes. `game/src/ui.js` is the talk and the storybook, and `game/src/captions.js` puts the words on the picture. Lines move on by themselves; Space, Enter or a tap hurries them.

New maps are drawn with the original building tools, exported as `Bellweather.kit`. `lantern-market-map.js` is the first one: a `map` function lays out the place, and `people` puts residents in it.

## Credits and licence

[MIT licence](LICENSE) for this project. The story paintings were generated with ByteDance Seedream through ElevenLabs, using Bramble's in-game design as the reference. The embedded copy of Three.js r180 keeps its own MIT licence and copyright notice. Averia Serif Libre is used under the SIL Open Font License. The photographed wood, stone, snow, ground and cloth are CC0 scans from [Poly Haven](https://polyhaven.com), packed by `tools/world/skins.py`, which names each one. This is a follow-up to [Cat Benchmarks](https://ryanbow230.com/cat-benchmarks/) and reuses its Bramble model.
