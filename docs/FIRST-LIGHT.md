# First Light cats — complete

**Handoff to Claude Code / Opus 5.6** · The approved Option D is the default in-game 3D cast on `codex/last-wind-bell`. GPT-6.3 created the First Light cats. Opus 5.6 built The Golden Trail around them. This work builds on the original GitHub Copilot and GPT-6.3 Astra town, cat sculpt and engine.

No import or rig swap is pending. Use the existing game actors and continue working on the chapters. The game draws these cats procedurally on its own rig (Three.js r180). Route B from the cat brief preserves the groom, eyes and poses. There are no separate GLB models or animation clips.

## Preview

- In the repo, run `npm run dev` and open [the cast viewer](http://127.0.0.1:5210/cats.html). The normal game starts at [the story](http://127.0.0.1:5210/). The viewer is a development page and leaves saves alone.
- In the portable folder, run `python launch.py` or double-click `Open-First-Light.cmd` on Windows. The viewer runs on localhost with Python 3 and a WebGL 2 browser. Everything it loads is in the folder. Close the server when finished.
- Select one cat, drag to turn, scroll to zoom, and press H to hide the controls. The pose menu covers idle, walk in place, sit, stand to sit, curled sleep, lie down, paw reach and blink. Select the camera first, then the pose. For repeatable shots use `cats.html?cat=Odin&still`.
- See [the cast](first-light/cast.jpg) and [four views per cat](first-light/angles.jpg). The viewer stages everyone on the same stretch of Lantern Market. The story uses each chapter's own placement and lighting.

## Source and ownership

| File | Responsibility |
| --- | --- |
| `engine/soft.py` | First Light proportions, face deformation, eye and coat shaders, groom density, tail sweep and scarf material. Edit here. |
| `engine/extract.py` | Applies the checked patches to the original engine, including `soft.patches` after first-person support. Generates `game/public/engine.js`. |
| `game/public/cat.bin`, `tools/cat/` | Shared sculpt, fur flow and Blender tools. No sculpt rebuild is needed for this change. |
| `game/src/engine.js` | Loads the engine and sculpt. The default `E.look = 'anime'` enables First Light. The earlier `?look=painted` remains an alternative. |
| `game/src/first-light.js` | Readable example of casting, aiming the camera and supplying a pose each frame. In the portable folder, viewer modules are under `game/public/src/`. |
| `game/src/main.js`, `game/src/first.js`, `game/src/pose.js` | Story control, first-person visibility, front paws, sitting and lying down. Keep these in charge of gameplay. |

Build with `npm run build` from the repo root after changing engine code. It regenerates the engine and the website's `play/` directory. Refresh the portable folder by running `python tools/cat/export-first-light.py PATH_TO_NEW_FOLDER`. Use a new destination each time. The original bundled engine is an upstream build. Its first-party changes live in the readable Python, GLSL and JS sources.

## Adding and animating cats

`E.open()` builds Bramble and supplies `cast(look, at)` to a chapter's `people` function. The underlying builder is `E.Cat(view, actor, look)` (internal name `Bh`). Use `cast` for residents so the game also registers their shadow, updates and visibility.

```js
people({ cast }, E) {
  this.guest = cast({ ...E.residents.Mochi, size: .27, firstLightDensity: .38 },
                    { x: 1, y: 0, z: 3, yaw: 0 });
}
```

Keep the original names for Odin and Solaire. Their tuxedo and solid-black palettes use a specific shader branch. Other cats keep their chapter paint callbacks, iris colours and size. Kumo has one blue and one amber eye. Mabel wears her folded bath towel. Residents have no bells, collars or scarves. Bramble's green eyes, blaze and red scarf follow F5a and F5b. Her scarf is separately accessible as `B.cat.collar`. Silent Peaks switches its visibility. Preserve the head group used by towels and the limb groups used by first-person paws. Films, painted plates, statues and portraits are separate assets.

The runtime calls `rig.update(time, dt, hidden, lookAtCamera, lead)`. In a chapter, use the existing `g.lead_`, `act`, `g.stroll` and story cue helpers instead of running a second update loop. For a standalone pose see `poseCat(cat, time, dt, state)` in the viewer. Position is ground-centred in metres, Y up, facing +Z at zero yaw. Angles are radians. Time and dt are seconds. Supply `x, y, z, facing, metres, speed, turn, nod, blink, sit, curl, sleep, reach`. The stride is distance divided by 0.92 m. Blend poses from 0 to 1. The rig also blinks automatically. `rig.meow()` drives the mouth. The preview sets walking distance in place. The game moves the actor and plants the feet.

## Rendering cost and checks

The following are allocated fur instances per rig from `rig.hairs`. The renderer reduces the drawn count by camera distance. They are not triangle counts.

| Rig | Fur instances |
| --- | ---: |
| Odin | 337,686 |
| Solaire | 331,740 |
| Bramble | 155,039 |
| Stanley | 173,344 |
| Mabel | 153,522 |
| Yuzu, Sora, Mochi, Nori | 39,491 each |
| Kumo and alley cats x, y, z | 39,401 each |

Set `firstLightDensity: .38` on a resident look for crowd detail. Use `1.48` for a featured speaking cat or `3.2` for a close-up like Odin. Do not apply the close-up setting to the whole market. Check memory and frame time on the target device.

Verified in Chrome on Windows with the production build and the portable viewer. All 13 actors rendered in eight sampled poses each. The production checks covered the Odin and Solaire dialogue shots and first-person paws in the bathhouse. This was a spot check of the story.

For regression checks, use `?dev&at=4&view=third` for Solaire, `?dev&at=6&view=third` for Odin and `?dev&at=12` for the first-person bathhouse. Check both dialogue shots, the paw groups and Mabel's towel. Also check the scarf removal and return whenever changing the Silent Peaks sequence.
