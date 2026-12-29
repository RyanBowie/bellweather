# Bellweather: The Last Wind Bell

A walking storybook about a small cat and a lost baby skyfish.

> An independent community project. The original town, cats and engine were built with GitHub Copilot and GPT-6.3 Astra. The story version was built with Claude Code. Shared under the MIT licence, as is, without warranty. Not a Microsoft product or supported by Microsoft.

![Bramble and Pip on the bridge](game/public/panels/F2-04.webp)

The wind has stopped, and Pip has fallen out of the sky. Walk him home as Bramble: hold **W** and follow the path. There are no quests, scores or timers. Painted story scenes join one chapter to the next, and every chapter has its own map.

**Chapters 1 to 3 are playable.** The full story is in [docs/SCRIPT.md](docs/SCRIPT.md).

| Chapter | Map | State |
| --- | --- | --- |
| 1. Firefly Lane | Rainy lantern-lit street | Playable |
| 2. Lantern Market | Crowded, steaming night market | Playable |
| 3. Sleeping Canal | Still teal water in the mist, by boat | Playable |
| 4. Whispering Woods | Moonlit forest, a waterfall and a row of stone cats | Playable |
| 5. Mountain Bathhouse | Steam, cedar and gold light | Playable |
| 6. Silent Peaks | Deep snow, a white-out, dawn above the clouds | Playable |
| 7. Shrine Above the Clouds | Dawn above a sea of cloud | Written |

## Controls

| | Keyboard and mouse | Touch | Gamepad |
| --- | --- | --- | --- |
| Walk, step back | W, S or the arrow keys | Hold the screen | Left stick |
| Look around | Drag | Drag | Right stick |
| Meow, next line | E (Space also turns the page) | Tap | A |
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
- `game/src/foliage.js` grows the greenery: `makeGrass` blade by blade, `makeLeaves` for crowns, bushes and blossom. `regrow` replaces every tree and bush the original kit planted, and `seams` finds the foot of walls for wild grass. All four maps use it.
- Light rays walk the sun's shadow map, which the leaves are drawn into, so every beam comes through a real gap. `engine/pose.py` adds the sitting pose.
- `tools/world/mural_fix.py` and `mural_bell.py` finish the bathhouse mural: they repair a few painted cats and repaint its bell large enough for a close-up.
- `tools/cat/` makes the cats. `rest.mjs` exports the original rest shapes, `sculpt.py` reshapes and grooms them in Blender, and the result is `game/public/cat.bin`. Every cat shares the sculpt; each keeps its own markings.
- `tools/world/textures.py` makes the surfaces in `game/public/surfaces/` (wood, plaster, stone, tile, bark, moss, cloth, metal).
- `game/src/engine.js` starts that engine and adds Pip.
- `game/src/chapters/` holds one file per chapter: its map, camera and scenes.
- `game/src/film.js` plays the painted scenes. `game/src/ui.js` is the dialogue and storybook.

New maps are drawn with the original building tools, exported as `Bellweather.kit`. `lantern-market-map.js` is the first one: a `map` function lays out the place, and `people` puts residents in it.

## Credits and licence

[MIT licence](LICENSE) for this project. The story paintings were generated with ByteDance Seedream through ElevenLabs, using Bramble's in-game design as the reference. The embedded copy of Three.js r180 keeps its own MIT licence and copyright notice. Averia Serif Libre is used under the SIL Open Font License. This is a follow-up to [Cat Benchmarks](https://ryanbow230.com/cat-benchmarks/) and reuses its Bramble model.
